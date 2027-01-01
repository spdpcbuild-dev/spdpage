"""A14 fixture tests. No subprocess, network or real GitHub/registry operations."""
import copy
import datetime as dt
import importlib.util
import pathlib
import tempfile
import unittest

ROOT = pathlib.Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location("release_policy", ROOT / "scripts/release-policy.py")
policy = importlib.util.module_from_spec(spec)
spec.loader.exec_module(policy)

BETA_SHA = "b" * 40
LATEST_SHA = "a" * 40
OTHER_SHA = "c" * 40
DIGEST = "sha256:" + "d" * 64
OLD_DIGEST = "sha256:" + "e" * 64
DATA = {"version": "1.0.7", "iteration": 1, "sha": BETA_SHA, "digest": DIGEST,
        "published_at": "2027-01-01T10:00:00Z", "run_id": 10, "run_attempt": 1}
DUE = policy.stamp("2027-01-06T10:00:00Z")
RC_DUE = policy.stamp("2027-01-16T10:00:00Z")


class Fake:
    def __init__(self):
        self.branches = {"beta": BETA_SHA, "latest": LATEST_SHA, "dev": OTHER_SHA}
        self.versions = {BETA_SHA: "1.0.7", LATEST_SHA: "1.0.6", OTHER_SHA: "1.0.8"}
        self.tags = {"beta": DIGEST, policy.beta_tag(DATA): DIGEST, "beta-" + BETA_SHA: DIGEST,
                     "latest": OLD_DIGEST, "1.0.6": OLD_DIGEST}
        self.release_rows = {}
        self.git_tags = {}
        self.records = [DATA]
        self.open_issues = []
        self.writes = []
        self.valid_run = True
        self.trees = {}
        self.readmes = {"README.md": "# SPDpage\n\nEnglish.\n", "README.pl.md": "# SPDpage\n\nPolski.\n"}
        self.next_readmes = None

    def branch(self, name):
        return self.branches.get(name)

    def version(self, sha):
        return self.versions[sha]

    def evidence_for(self, sha, version):
        return next((copy.deepcopy(x) for x in self.records if x["sha"] == sha and x["version"] == version), None)

    def check_run(self, data):
        policy.fail_unless(self.valid_run, "unsuccessful beta build")

    def blockers(self):
        return self.open_issues

    def previous_rc(self):
        return self.release_rows.get(policy.rc_tag(DATA))

    def verify_tag(self, tag, sha, optional=False):
        if tag in self.git_tags:
            policy.fail_unless(self.git_tags[tag] == sha, "tag conflict")
            return True
        policy.fail_unless(optional, "tag absent")
        return False

    def digest(self, tag, optional=False):
        value = self.tags.get(tag)
        policy.fail_unless(value or optional, "tag absent")
        return value

    def verify_image(self, data, channel):
        tag = policy.beta_tag(data) if channel == "beta" else policy.rc_tag(data)
        for label in (tag, channel, channel + "-" + data["sha"]):
            policy.fail_unless(self.digest(label) == data["digest"], "digest conflict")

    def release(self, tag):
        return self.release_rows.get(tag)

    def move_rc(self, sha):
        if self.branch("rc") != sha:
            self.writes.append(("branch", "rc", sha))
            self.branches["rc"] = sha

    def cli(self, args):
        assert args[:4] == ["docker", "buildx", "imagetools", "create"]
        assert args[-1] == policy.IMAGE + "@" + DIGEST
        for index, value in enumerate(args):
            if value == "-t":
                tag = args[index + 1].split(":")[1]
                assert tag.startswith("rc") or "-rc." in tag
                self.writes.append(("image", tag))
                self.tags[tag] = DIGEST
        return ""

    def post(self, path, data):
        self.writes.append(("post", path))
        if path == "releases":
            assert data["prerelease"] is True and data["make_latest"] == "false"
            tag = data["tag_name"]
            self.git_tags[tag] = data["target_commitish"]
            row = {**data, "published_at": policy.utc_iso(DUE), "html_url": "fixture://" + tag}
            self.release_rows[tag] = row
            return row
        if path == "git/trees":
            self.next_readmes = {entry["path"]: entry["content"] for entry in data["tree"]}
            assert set(self.next_readmes) <= set(self.readmes)
            return {"sha": "tree"}
        if path == "git/commits":
            return {"sha": "docs"}
        raise AssertionError(path)

    def patch(self, path, data):
        assert path == "git/refs/heads/latest"
        assert data["force"] is False
        self.readmes.update(self.next_readmes)
        self.writes.append(("docs-only", tuple(self.next_readmes)))

    def get(self, path, optional=False):
        if path.startswith("git/trees/"):
            return self.trees[path.split("/")[2].split("?")[0]]
        if path.startswith("git/commits/"):
            return {"tree": {"sha": "tree"}}
        raise AssertionError(path)

    def file(self, path, sha):
        return self.readmes[path], "fake-sha"


class ReleasePolicyTests(unittest.TestCase):
    def assert_stable_untouched(self, fake):
        self.assertEqual(fake.tags["latest"], OLD_DIGEST)
        self.assertEqual(fake.tags["1.0.6"], OLD_DIGEST)
        self.assertEqual(fake.branches["latest"], LATEST_SHA)
        self.assertNotIn("1.0.7", fake.tags)

    def test_exact_five_days_and_dry_run_no_writes(self):
        fake = Fake()
        self.assertEqual(policy.check_candidate(fake, DUE - dt.timedelta(seconds=1))["state"], "waiting")
        self.assertEqual(policy.check_candidate(fake, DUE), {"state": "ready", "candidate": DATA})
        self.assertEqual(fake.writes, [])
        self.assert_stable_untouched(fake)

    def test_success_and_repeated_concurrent_snapshot_use_no_second_mutation(self):
        fake = Fake()
        first = policy.check_candidate(fake, DUE)["candidate"]
        second = policy.check_candidate(fake, DUE)["candidate"]
        result = policy.promote(fake, first, DUE)
        self.assertTrue(result["prerelease"])
        self.assertEqual(fake.branches["rc"], BETA_SHA)
        self.assertEqual(fake.tags["rc"], DIGEST)
        writes_after_first = copy.deepcopy(fake.writes)
        self.assertEqual(policy.promote(fake, second, DUE), result)
        self.assertEqual(fake.writes, writes_after_first)
        self.assert_stable_untouched(fake)

    def test_blocker_and_beta_changes_revalidated_after_smoke(self):
        fake = Fake()
        expected = policy.check_candidate(fake, DUE)["candidate"]
        fake.open_issues = [{"number": 123}]
        self.assertEqual(policy.check_candidate(fake, DUE)["state"], "blocked")
        with self.assertRaises(policy.Blocked):
            policy.promote(fake, expected, DUE)
        fake.open_issues = []
        fake.branches["beta"] = OTHER_SHA
        self.assertEqual(policy.check_candidate(fake, DUE)["state"], "waiting")
        with self.assertRaises(policy.Blocked):
            policy.promote(fake, expected, DUE)
        self.assertEqual(fake.writes, [])
        self.assert_stable_untouched(fake)

    def test_dev_change_does_not_change_release_source(self):
        fake = Fake()
        expected = policy.check_candidate(fake, DUE)["candidate"]
        fake.branches["dev"] = "f" * 40
        result = policy.promote(fake, expected, DUE)
        self.assertEqual(result["target_commitish"], BETA_SHA)
        self.assert_stable_untouched(fake)

    def test_unsuccessful_beta_or_registry_drift_blocks(self):
        fake = Fake()
        fake.valid_run = False
        with self.assertRaises(policy.Blocked):
            policy.check_candidate(fake, DUE)
        fake.valid_run = True
        fake.tags["beta"] = OLD_DIGEST
        with self.assertRaises(policy.Blocked):
            policy.check_candidate(fake, DUE)
        self.assertEqual(fake.writes, [])
        self.assert_stable_untouched(fake)

    def test_conflicting_immutable_rc_never_overwritten(self):
        fake = Fake()
        fake.tags[policy.rc_tag(DATA)] = OLD_DIGEST
        with self.assertRaises(policy.Blocked):
            policy.promote(fake, DATA, DUE)
        self.assertEqual(fake.writes, [])
        self.assert_stable_untouched(fake)

    def test_stable_requires_actual_rc_age_blocker_free_exact_digest_and_source(self):
        fake = Fake()
        policy.promote(fake, DATA, DUE)
        snapshot = copy.deepcopy(fake.writes)
        with self.assertRaises(policy.Blocked):
            policy.stable_source(fake, BETA_SHA, DATA["version"], 1, DIGEST, RC_DUE - dt.timedelta(seconds=1))
        with self.assertRaises(policy.Blocked):
            policy.stable_source(fake, BETA_SHA, DATA["version"], 1, OLD_DIGEST, RC_DUE)
        fake.open_issues = [{"number": 151}]
        with self.assertRaises(policy.Blocked):
            policy.stable_source(fake, BETA_SHA, DATA["version"], 1, DIGEST, RC_DUE)
        fake.open_issues = []
        self.assertEqual(policy.stable_source(fake, BETA_SHA, DATA["version"], 1, DIGEST, RC_DUE), BETA_SHA)
        self.assertEqual(snapshot, fake.writes)
        self.assert_stable_untouched(fake)

    def test_docs_only_commit_allowed_but_code_change_denied(self):
        fake = Fake()
        policy.promote(fake, DATA, DUE)
        entry = {"path": "app.js", "sha": "same", "type": "blob", "mode": "100644"}
        other = {"path": "README.md", "sha": "new", "type": "blob", "mode": "100644"}
        fake.trees = {OTHER_SHA: {"tree": [entry, other]}, BETA_SHA: {"tree": [entry]}}
        self.assertEqual(policy.stable_source(fake, OTHER_SHA, DATA["version"], 1, DIGEST, RC_DUE), BETA_SHA)
        fake.trees[OTHER_SHA]["tree"][0] = {**entry, "sha": "changed"}
        with self.assertRaises(policy.Blocked):
            policy.stable_source(fake, OTHER_SHA, DATA["version"], 1, DIGEST, RC_DUE)

    def test_readme_notice_idempotent_and_preserves_surrounding_content(self):
        original = "English | Polski\n\n# SPDpage\n\nBody.\n"
        text = policy.readme_notice(original, "**Test RC**")
        self.assertEqual(text.count(policy.NOTICE_START), 1)
        self.assertEqual(policy.readme_notice(text, "**Test RC**"), text)
        self.assertEqual(policy.readme_notice(text, None), original)

    def test_bilingual_announcement_and_cleanup_are_docs_only(self):
        fake = Fake()
        policy.promote(fake, DATA, DUE)
        self.assertTrue(policy.update_readmes(fake))
        self.assertFalse(policy.update_readmes(fake))
        self.assertIn("ready for testing", fake.readmes["README.md"])
        self.assertIn("gotowy do testów", fake.readmes["README.pl.md"])
        self.assertIn("2027-01-16", fake.readmes["README.md"])
        with tempfile.TemporaryDirectory() as tmp:
            root = pathlib.Path(tmp)
            (root / "pl").mkdir()
            (root / "index.html").write_text("<html><main>EN</main></html>")
            (root / "pl/index.html").write_text("<html><main>PL</main></html>")
            policy.inject_pages(fake, root)
            self.assertIn("ready for testing", (root / "index.html").read_text())
            self.assertIn("gotowy do testów", (root / "pl/index.html").read_text())
        self.assert_stable_untouched(fake)
        # Merely moving latest/package.json is not equivalent to a published stable release.
        fake.versions[LATEST_SHA] = "1.0.7"
        self.assertIsNotNone(policy.notice_for(fake))
        fake.release_rows["1.0.7"] = {"prerelease": False, "draft": False}
        self.assertIsNone(policy.notice_for(fake))
        self.assertTrue(policy.update_readmes(fake))
        self.assertEqual(fake.readmes["README.md"], "# SPDpage\n\nEnglish.\n")

    def test_workflow_smoke_gate_and_shared_publish_lock(self):
        yaml = (ROOT / ".github/workflows/release-candidate.yml").read_text()
        self.assertIn("runner: [ubuntu-24.04, ubuntu-24.04-arm]", yaml)
        self.assertIn("fail-fast: false", yaml)
        self.assertIn("needs.smoke.result == 'success'", yaml)
        self.assertIn("concurrency: spdpage-publish", yaml)
        self.assertIn("default: true", yaml)
        self.assertNotIn("stable-source", yaml)
        existing = (ROOT / ".github/workflows/docker-image.yml").read_text()
        self.assertIn("github.actor == github.repository_owner && github.ref == 'refs/heads/latest'", existing)
        self.assertIn('python3 scripts/release-policy.py stable-source', existing)
        self.assertIn("cancel-in-progress: ${{ github.ref == 'refs/heads/dev' }}", existing)


if __name__ == "__main__":
    unittest.main()
