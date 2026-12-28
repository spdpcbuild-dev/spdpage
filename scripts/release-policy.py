#!/usr/bin/env python3
"""Channel policy: beta evidence, automatic RC only, and docs-only notices.

All mutable commands require exact repository + explicit mode; `plan` is read-only.
No command promotes latest or builds an image. The owner-only existing Docker workflow retains that job.
"""
import argparse
import base64
import datetime as dt
import json
import os
import pathlib
import re
import subprocess
import sys

REPO = "spdpcbuild-dev/spdpage"
IMAGE = "ghcr.io/" + REPO
BLOCKER = "release-blocker"
EVIDENCE_PREFIX = "spdpage-beta-ready/"
NOTICE_START = "<!-- SPDpage RC announcement -->"
NOTICE_END = "<!-- /SPDpage RC announcement -->"
VERSION = re.compile(r"^[0-9]+\.[0-9]+\.[0-9]+$")
SHA = re.compile(r"^[a-f0-9]{40}$")
DIGEST = re.compile(r"^sha256:[a-f0-9]{64}$")
STAMP = re.compile(r"^[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2}Z$")


class Blocked(RuntimeError):
    """Known policy violation; never continue with publication."""


def stamp(value):
    if not isinstance(value, str) or not STAMP.fullmatch(value):
        raise Blocked("Invalid UTC timestamp")
    return dt.datetime.fromisoformat(value.replace("Z", "+00:00"))


def utc_now():
    return dt.datetime.now(dt.timezone.utc).replace(microsecond=0)


def utc_iso(value):
    return value.astimezone(dt.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


def version_tuple(value):
    if not isinstance(value, str) or not VERSION.fullmatch(value):
        raise Blocked("Invalid stable version")
    return tuple(map(int, value.split(".")))


def fail_unless(condition, message):
    if not condition:
        raise Blocked(message)


def evidence(data):
    fail_unless(isinstance(data, dict), "Invalid beta evidence")
    keys = {"version", "iteration", "sha", "digest", "published_at", "run_id", "run_attempt"}
    fail_unless(set(data) == keys, "Unexpected evidence fields")
    version_tuple(data["version"])
    for key in ("iteration", "run_id", "run_attempt"):
        fail_unless(type(data[key]) is int and data[key] > 0, "Invalid " + key)
    fail_unless(isinstance(data["sha"], str) and SHA.fullmatch(data["sha"]), "Invalid source SHA")
    fail_unless(isinstance(data["digest"], str) and DIGEST.fullmatch(data["digest"]), "Invalid image digest")
    stamp(data["published_at"])
    return data


def beta_tag(data):
    return f'{data["version"]}-beta.{data["iteration"]}'


def rc_tag(data):
    return f'{data["version"]}-rc.{data["iteration"]}'


def rc_metadata(data, released):
    return {"beta": evidence(data), "rc_published_at": utc_iso(released)}


def rc_notes(meta):
    data = meta["beta"]
    date = stamp(meta["rc_published_at"]) + dt.timedelta(days=10)
    ver = data["version"]
    lines = [
        f"**SPDpage {ver} Release Candidate is ready for testing.** It is meant to become the next stable release, on {date:%Y-%m-%d} at the earliest, and only with the owner's explicit approval. Run it beside your present version and tell us what works and what does not. Make a backup first in Settings > Backup. Image: `{IMAGE}:rc`. Remarks: [issues on GitHub](https://github.com/{REPO}/issues). Stable remains `latest`.",
        "",
        f"**SPDpage {ver} Release Candidate jest gotowy do testów.** To wersja, która ma zostać następnym stabilnym wydaniem, najwcześniej {date:%d.%m.%Y} i tylko za zgodą właściciela. Uruchom ją obok swojej obecnej i daj znać, co działa, a co nie. Przed próbą zrób kopię w Ustawienia > Kopia zapasowa. Obraz: `{IMAGE}:rc`. Uwagi: [zgłoszenia na GitHubie](https://github.com/{REPO}/issues). Stabilna wersja to nadal `latest`.",
        "",
        f"Tested SHA: `{data['sha']}`",
        f"Manifest digest: `{data['digest']}`",
        "",
        "<!-- SPDpage RC metadata: " + json.dumps(meta, separators=(",", ":"), sort_keys=True) + " -->",
        "",
    ]
    return "\n".join(lines)


def parse_rc_release(release):
    fail_unless(release and release.get("prerelease") and not release.get("draft"), "Missing RC prerelease")
    matches = re.findall(r"<!-- SPDpage RC metadata: (\{[^\n]+\}) -->", release.get("body") or "")
    fail_unless(len(matches) == 1, "RC evidence missing or ambiguous")
    meta = json.loads(matches[0])
    fail_unless(set(meta) == {"beta", "rc_published_at"}, "Invalid RC metadata")
    data = evidence(meta["beta"])
    fail_unless(release["tag_name"] == rc_tag(data), "RC tag mismatch")
    # Use GitHub's timestamp, not a self-reported earlier time, for the actual waiting gate.
    actual = stamp(release["published_at"])
    stated = stamp(meta["rc_published_at"])
    fail_unless(-dt.timedelta(seconds=60) <= actual - stated < dt.timedelta(hours=1), "RC timestamps disagree")
    return meta, actual


def due(data, now):
    return now >= stamp(evidence(data)["published_at"]) + dt.timedelta(days=5)


def stable_due(release, now):
    _, actual = parse_rc_release(release)
    return now >= actual + dt.timedelta(days=10)


class GitHub:
    def __init__(self):
        # Even dry-run guards the production target; use fixtures in unit tests.
        fail_unless(os.environ.get("GITHUB_REPOSITORY") == REPO, "Unexpected repository")

    def cli(self, command, optional=False, data=None):
        proc = subprocess.run(command, input=json.dumps(data) if data is not None else None,
                              text=True, capture_output=True, check=False)
        if proc.returncode:
            if optional and ("HTTP 404" in proc.stderr or "manifest unknown" in proc.stderr.lower() or "not found" in proc.stderr.lower()):
                return None
            raise Blocked(f"{command[0]} command failed: {proc.stderr.strip()[:500]}")
        return proc.stdout

    def get(self, path, optional=False):
        result = self.cli(["gh", "api", f"repos/{REPO}/{path}"], optional)
        return None if result is None else json.loads(result)

    def pages(self, path):
        return json.loads(self.cli(["gh", "api", "--paginate", "--slurp", f"repos/{REPO}/{path}"]))

    def post(self, path, data):
        return json.loads(self.cli(["gh", "api", "--method", "POST", f"repos/{REPO}/{path}", "--input", "-"], data=data))

    def patch(self, path, data):
        return json.loads(self.cli(["gh", "api", "--method", "PATCH", f"repos/{REPO}/{path}", "--input", "-"], data=data))

    def branch(self, name):
        info = self.get("git/ref/heads/" + name, optional=True)
        return info["object"]["sha"] if info else None

    def file(self, path, ref):
        result = self.get(f"contents/{path}?ref={ref}")
        return base64.b64decode(result["content"]).decode(), result["sha"]

    def version(self, sha):
        content, _ = self.file("package.json", sha)
        version = json.loads(content)["version"]
        version_tuple(version)
        return version

    def digest(self, tag, optional=False):
        result = self.cli(["docker", "buildx", "imagetools", "inspect", IMAGE + ":" + tag], optional)
        if result is None:
            return None
        match = re.search(r"^Digest:\s+(sha256:[0-9a-f]{64})\s*$", result, re.M)
        fail_unless(match, "Missing digest in registry response")
        return match.group(1)

    def release(self, tag):
        return self.get("releases/tags/" + tag, optional=True)

    def blockers(self):
        fail_unless(self.get("labels/" + BLOCKER, optional=True) is not None, f"Create label {BLOCKER} before enabling automation")
        return [issue for page in self.pages(f"issues?state=open&labels={BLOCKER}&per_page=100") for issue in page]

    def check_run(self, data):
        run = self.get(f'actions/runs/{data["run_id"]}')
        fail_unless(run.get("status") == "completed" and run.get("conclusion") == "success" and
                    run.get("run_attempt") == data["run_attempt"] and run.get("head_branch") == "beta" and
                    run.get("head_sha") == data["sha"] and run.get("event") == "workflow_dispatch" and
                    run.get("path", "").split("@")[0] == ".github/workflows/docker-image.yml" and
                    (run.get("actor") or {}).get("login") == REPO.split("/")[0],
                    "Beta was not published by a successful owner-approved workflow")
        jobs = self.get(f'actions/runs/{data["run_id"]}/attempts/{data["run_attempt"]}/jobs?per_page=100')["jobs"]
        results = {job["name"]: job.get("conclusion") for job in jobs}
        required = ("check", "image", "try (ubuntu-24.04)", "try (ubuntu-24.04-arm)", "publish", "beta-record")
        fail_unless(all(results.get(name) == "success" for name in required), "Beta workflow did not pass all publication gates")

    def evidence_for(self, sha, version):
        refs = self.get("git/matching-refs/tags/" + EVIDENCE_PREFIX.rstrip("/"))
        found = []
        prefix = "refs/tags/" + EVIDENCE_PREFIX + version + "-beta."
        for ref in refs:
            if not ref["ref"].startswith(prefix):
                continue
            fail_unless(ref["object"]["type"] == "tag", "Expected an annotated evidence tag")
            tag = self.get("git/tags/" + ref["object"]["sha"])
            data = evidence(json.loads(tag["message"]))
            fail_unless(tag["object"].get("sha") == data["sha"] and tag["object"].get("type") == "commit",
                        "Evidence tag does not point to its recorded commit")
            fail_unless(ref["ref"] == "refs/tags/" + EVIDENCE_PREFIX + beta_tag(data), "Wrong evidence tag name")
            if data["sha"] == sha:
                found.append(data)
        return max(found, key=lambda x: x["iteration"], default=None)

    def verify_image(self, data, channel):
        tag = beta_tag(data) if channel == "beta" else rc_tag(data)
        for label in (tag, channel, channel + "-" + data["sha"]):
            fail_unless(self.digest(label) == data["digest"], f"Published {channel} digest changed: {label}")

    def verify_tag(self, tag, sha, optional=False):
        info = self.get("git/ref/tags/" + tag, optional=optional)
        if info is None:
            return False
        obj = info["object"]
        if obj["type"] == "tag":
            obj = self.get("git/tags/" + obj["sha"])["object"]
        fail_unless(obj["type"] == "commit" and obj["sha"] == sha, f"Tag {tag} points to a different commit")
        return True

    def previous_rc(self):
        releases = [item for page in self.pages("releases?per_page=100") for item in page]
        candidates = []
        for release in releases:
            tag = release.get("tag_name", "")
            match = re.fullmatch(r"(\d+\.\d+\.\d+)-rc\.(\d+)", tag)
            if match and release.get("prerelease") and not release.get("draft"):
                candidates.append((version_tuple(match.group(1)), int(match.group(2)), release))
        return max(candidates, key=lambda x: x[:2], default=(None, None, None))[2]

    def move_rc(self, sha):
        previous = self.branch("rc")
        if previous == sha:
            return
        if previous is None:
            self.post("git/refs", {"ref": "refs/heads/rc", "sha": sha})
        else:
            compare = self.get(f"compare/{previous}...{sha}")
            fail_unless(compare["status"] in ("ahead", "identical"), "RC branch would not fast-forward")
            self.patch("git/refs/heads/rc", {"sha": sha, "force": False})
        fail_unless(self.branch("rc") == sha, "RC branch update could not be verified")


def check_candidate(client, now):
    beta = client.branch("beta")
    if beta is None:
        return {"state": "waiting", "reason": "Beta branch not present"}
    version = client.version(beta)
    latest = client.branch("latest")
    fail_unless(latest, "Stable branch absent")
    if version_tuple(version) <= version_tuple(client.version(latest)):
        return {"state": "waiting", "reason": "This beta is no newer than stable"}
    data = client.evidence_for(beta, version)
    if data is None:
        return {"state": "waiting", "reason": "No owner-approved beta evidence for the current HEAD"}
    client.check_run(data)
    if not due(data, now):
        return {"state": "waiting", "reason": "Five full days have not elapsed"}
    blockers = client.blockers()
    if blockers:
        return {"state": "blocked", "reason": "Open release-blocker issue(s)", "issues": [i["number"] for i in blockers]}
    previous = client.previous_rc()
    if previous:
        old, _ = parse_rc_release(previous)
        old = old["beta"]
        fail_unless((version_tuple(old["version"]), old["iteration"]) <=
                    (version_tuple(data["version"]), data["iteration"]), "A newer RC already exists")
        if old == data:
            client.verify_tag(rc_tag(data), data["sha"])
            client.verify_image(data, "rc")
            fail_unless(client.branch("rc") == data["sha"], "Published RC branch differs from evidence")
            return {"state": "already", "candidate": data}
    client.verify_image(data, "beta")
    return {"state": "ready", "candidate": data}


def ensure_expected(client, expected, now):
    plan = check_candidate(client, now)
    fail_unless(plan["state"] in ("ready", "already") and plan["candidate"] == evidence(expected),
                "Beta evidence or blockers changed after smoke tests")
    return plan


def promote(client, expected, now):
    plan = ensure_expected(client, expected, now)
    if plan["state"] == "already":
        return client.release(rc_tag(expected))
    data = evidence(expected)
    tag = rc_tag(data)
    # Immutable existing tags are never overwritten; exact matches can resume a partial run.
    existing = client.digest(tag, optional=True)
    fail_unless(existing in (None, data["digest"]), "Immutable RC image already points to another digest")
    client.verify_tag(tag, data["sha"], optional=True)
    fail_unless(not client.release(tag), "Conflicting RC release")
    client.move_rc(data["sha"])
    client.verify_image(data, "beta")
    fail_unless(client.branch("beta") == data["sha"], "Beta changed during publication")
    fail_unless(not client.blockers(), "A blocker was opened during publication")
    tags = ([] if existing else [tag]) + ["rc-" + data["sha"], "rc"]
    args = ["docker", "buildx", "imagetools", "create"]
    for target in tags:
        args += ["-t", IMAGE + ":" + target]
    client.cli(args + [IMAGE + "@" + data["digest"]])
    client.verify_image(data, "rc")
    body = rc_notes(rc_metadata(data, now))
    release = client.post("releases", {"tag_name": tag, "target_commitish": data["sha"], "name": f"SPDpage {tag}",
                                       "body": body, "draft": False, "prerelease": True, "make_latest": "false"})
    parse_rc_release(release)
    client.verify_tag(tag, data["sha"])
    return release


def mark_beta(client, data):
    data = evidence(data)
    fail_unless(client.branch("beta") == data["sha"], "Beta source no longer current")
    fail_unless(client.version(data["sha"]) == data["version"], "Version mismatch")
    client.verify_image(data, "beta")
    name = EVIDENCE_PREFIX + beta_tag(data)
    old = client.get("git/ref/tags/" + name, optional=True)
    if old:
        fail_unless(old["object"]["type"] == "tag", "Evidence tag is not annotated")
        old_data = evidence(json.loads(client.get("git/tags/" + old["object"]["sha"])["message"]))
        fail_unless(all(old_data[k] == data[k] for k in ("version", "iteration", "sha", "digest")),
                    "Refusing to overwrite immutable beta evidence")
        return old_data
    obj = client.post("git/tags", {"tag": name, "message": json.dumps(data, sort_keys=True),
                                 "object": data["sha"], "type": "commit"})
    client.post("git/refs", {"ref": "refs/tags/" + name, "sha": obj["sha"]})
    return data


def comparable_tree(tree):
    fail_unless(not tree.get("truncated"), "Incomplete source comparison")
    # Only announcement README files and release notes are permitted to differ.
    # No other application code, configuration, workflows, website source or lockfiles may change.
    return {entry["path"]: (entry["type"], entry["mode"], entry["sha"]) for entry in tree["tree"]
            if entry["type"] != "tree" and entry["path"] not in ("README.md", "README.pl.md")
            and not entry["path"].startswith("docs/releases/")}


def stable_source(client, latest_sha, version, iteration, digest, now):
    release = client.release(f"{version}-rc.{iteration}")
    meta, _ = parse_rc_release(release)
    data = meta["beta"]
    fail_unless(data["version"] == version and data["iteration"] == iteration and data["digest"] == digest,
                "Approved data differs from published RC")
    fail_unless(stable_due(release, now), "Ten full days of RC testing have not elapsed")
    fail_unless(not client.blockers(), "Open release blocker")
    client.verify_tag(rc_tag(data), data["sha"])
    client.verify_image(data, "rc")
    fail_unless(client.branch("rc") == data["sha"], "RC branch differs")
    if latest_sha != data["sha"]:
        latest = client.get(f"git/trees/{latest_sha}?recursive=1")
        candidate = client.get(f'git/trees/{data["sha"]}?recursive=1')
        fail_unless(comparable_tree(latest) == comparable_tree(candidate), "Latest code differs from approved RC source")
    return data["sha"]


def readme_notice(content, announcement):
    start, end = content.count(NOTICE_START), content.count(NOTICE_END)
    fail_unless(start == end and start <= 1, "Ambiguous existing README notice")
    if start:
        prefix, rest = content.split(NOTICE_START)
        _, suffix = rest.split(NOTICE_END)
        content = prefix + suffix.lstrip("\n")
    if not announcement:
        return content
    # Keep language links and title where they were; insert at the canonical project heading.
    anchor = "# SPDpage\n"
    fail_unless(content.count(anchor) == 1, "Cannot identify README announcement position")
    return content.replace(anchor, anchor + "\n" + NOTICE_START + "\n> " + announcement + "\n" + NOTICE_END + "\n", 1)


def notice_for(client):
    latest = client.branch("latest")
    fail_unless(latest, "Stable branch absent")
    release = client.previous_rc()
    if not release:
        return None
    meta, _ = parse_rc_release(release)
    if version_tuple(meta["beta"]["version"]) <= version_tuple(client.version(latest)):
        # README cleanup only once an actual stable release exists, not on branch movement alone.
        stable = client.release(meta["beta"]["version"])
        if stable and not stable.get("prerelease") and not stable.get("draft"):
            return None
    notes = rc_notes(meta).split("\n\n")
    return {"en": notes[0], "pl": notes[1], "tag": release["tag_name"]}


def update_readmes(client):
    sha = client.branch("latest")
    notice = notice_for(client)
    entries = []
    for path, lang in (("README.md", "en"), ("README.pl.md", "pl")):
        content, _ = client.file(path, sha)
        changed = readme_notice(content, notice[lang] if notice else None)
        if changed != content:
            entries.append({"path": path, "mode": "100644", "type": "blob", "content": changed})
    if not entries:
        return False
    # Atomic docs-only update with a non-forced branch lease. No application tree changes.
    parent = client.get("git/commits/" + sha)
    tree = client.post("git/trees", {"base_tree": parent["tree"]["sha"], "tree": entries})
    commit = client.post("git/commits", {"message": "docs: update Release Candidate announcement [skip ci]",
                                        "tree": tree["sha"], "parents": [sha]})
    client.patch("git/refs/heads/latest", {"sha": commit["sha"], "force": False})
    return True


def inject_pages(client, root):
    notice = notice_for(client)
    if not notice:
        return
    import html
    # Markdown-to-HTML for known fixed text: escape all dynamic content and only replace the two known links.
    for path, lang in ((root / "index.html", "en"), (root / "pl" / "index.html", "pl")):
        raw = path.read_text()
        text = html.escape(notice[lang])
        text = re.sub(r"\*\*(.*?)\*\*", r"<strong>\1</strong>", text)
        text = re.sub(r"`([^`]+)`", r"<code>\1</code>", text)
        text = re.sub(r"\[([^]]+)\]\(https://github.com/spdpcbuild-dev/spdpage/issues\)",
                      r'<a href="https://github.com/spdpcbuild-dev/spdpage/issues">\1</a>', text)
        anchor = "<main>"
        fail_unless(raw.count(anchor) == 1, "Cannot locate project page main")
        banner = '<aside role="status" style="border:2px solid #d97706;padding:1rem;margin:1rem auto;max-width:70rem;border-radius:.5rem">' + text + "</aside>"
        path.write_text(raw.replace(anchor, anchor + banner, 1))


def output(values):
    path = os.environ.get("GITHUB_OUTPUT")
    if path:
        with open(path, "a", encoding="utf-8") as file:
            for key, value in values.items():
                file.write(f"{key}={value}\n")


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("command", choices=["plan", "mark-beta", "publish-rc", "stable-source", "announce", "pages"])
    parser.add_argument("--version")
    parser.add_argument("--iteration", type=int)
    parser.add_argument("--sha")
    parser.add_argument("--digest")
    parser.add_argument("--expected")
    parser.add_argument("--directory", type=pathlib.Path)
    args = parser.parse_args()
    client = GitHub()
    now = utc_now()
    if args.command == "plan":
        result = check_candidate(client, now)
        print(json.dumps(result, indent=2))
        output({"state": result["state"], "candidate": json.dumps(result.get("candidate", {}), separators=(",", ":"))})
    elif args.command == "mark-beta":
        fail_unless(os.environ.get("GITHUB_REF_NAME") == "beta" and
                    os.environ.get("GITHUB_EVENT_NAME") == "workflow_dispatch" and
                    os.environ.get("GITHUB_ACTOR") == REPO.split("/")[0], "Only owner beta dispatch records evidence")
        data = {"version": args.version, "iteration": args.iteration, "sha": args.sha, "digest": args.digest,
                "published_at": utc_iso(now), "run_id": int(os.environ["GITHUB_RUN_ID"]), "run_attempt": int(os.environ["GITHUB_RUN_ATTEMPT"])}
        print(json.dumps(mark_beta(client, data)))
    elif args.command == "publish-rc":
        fail_unless(os.environ.get("SPDPAGE_RC_PUBLISH") == "yes" and
                    (os.environ.get("GITHUB_EVENT_NAME") == "schedule" or
                     (os.environ.get("GITHUB_EVENT_NAME") == "workflow_dispatch" and os.environ.get("GITHUB_ACTOR") == REPO.split("/")[0])),
                    "Publication not authorized by candidate workflow")
        release = promote(client, json.loads(args.expected), now)
        print(release["html_url"])
    elif args.command == "stable-source":
        fail_unless(os.environ.get("GITHUB_REF_NAME") == "latest" and os.environ.get("GITHUB_EVENT_NAME") == "workflow_dispatch" and
                    os.environ.get("GITHUB_ACTOR") == REPO.split("/")[0], "Stable promotion requires an explicit owner dispatch")
        output({"sha": stable_source(client, args.sha, args.version, args.iteration, args.digest, now)})
    elif args.command == "announce":
        fail_unless(os.environ.get("SPDPAGE_RC_ANNOUNCE") == "yes", "Announcement not authorized")
        output({"changed": str(update_readmes(client)).lower()})
    elif args.command == "pages":
        inject_pages(client, args.directory)


if __name__ == "__main__":
    try:
        main()
    except (Blocked, KeyError, ValueError, json.JSONDecodeError) as exc:
        print(f"Release policy stopped: {exc}", file=sys.stderr)
        sys.exit(1)
