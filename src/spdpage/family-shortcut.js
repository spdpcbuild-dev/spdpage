import { slugPattern } from "./family";

// A saved page's own current address. Keep the script readable: restrict the only substituted
// values to a plain HTTP(S) origin (including IPv6) and the existing, validated page slug.
export function windowsShortcut(origin, slug) {
  if (typeof slug !== "string" || !slugPattern.test(slug)) throw new Error("Invalid page address");
  const url = new URL(origin);
  if (
    !["http:", "https:"].includes(url.protocol) ||
    url.username ||
    url.password ||
    url.pathname !== "/" ||
    url.search ||
    url.hash ||
    !/^(?:[a-z0-9.-]+|\[[a-f0-9:.]+\])$/i.test(url.hostname)
  ) {
    throw new Error("Invalid dashboard origin");
  }
  const link = `${url.origin}/${slug}`;
  // Running on the household member's Windows account, no elevation or execution-policy change.
  // GetFolderPath respects redirected/OneDrive Desktop locations. CreateNew is exclusive:
  // a pre-existing, different shortcut is NOT overwritten, even if it appeared after checking.
  const powershell = [
    "$ErrorActionPreference='Stop'",
    "$desktop=[Environment]::GetFolderPath([Environment+SpecialFolder]::DesktopDirectory)",
    "if (-not [IO.Directory]::Exists($desktop)) { throw 'Desktop folder not found.' }",
    "$path=[IO.Path]::Combine($desktop, ('SPDpage - ' + $env:SPD_SLUG + '.url'))",
    "$lines=@('[InternetShortcut]', ('URL=' + $env:SPD_URL))",
    "if ([IO.File]::Exists($path)) { $old=[IO.File]::ReadAllLines($path); if (($old -contains $lines[0]) -and ($old -ccontains $lines[1])) { Write-Host ('Shortcut already exists: ' + $path); exit 0 }; throw ('A different file already exists: ' + $path) }",
    "$stream=[IO.File]::Open($path,[IO.FileMode]::CreateNew,[IO.FileAccess]::Write,[IO.FileShare]::None)",
    "try { $writer=[IO.StreamWriter]::new($stream,[Text.Encoding]::ASCII); try { foreach($line in $lines) { $writer.WriteLine($line) } } finally { $writer.Dispose() } } finally { $stream.Dispose() }",
    "Write-Host ('Shortcut created: ' + $path)",
  ].join("; ");
  return [
    "@echo off",
    "setlocal",
    `set "SPD_URL=${link}"`,
    `set "SPD_SLUG=${slug}"`,
    `powershell.exe -NoLogo -NoProfile -NonInteractive -Command "${powershell}"`,
    "if errorlevel 1 (",
    "  echo SPDpage: Could not create the shortcut. No existing file was overwritten.",
    "  pause",
    "  exit /b 1",
    ")",
    "pause",
    "exit /b 0",
    "",
  ].join("\r\n");
}

export function downloadWindowsShortcut(origin, slug) {
  const blob = new Blob([windowsShortcut(origin, slug)], { type: "application/octet-stream" });
  const href = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = href;
  anchor.download = `SPDpage-${slug}-desktop.cmd`;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  // Let the browser consume the object URL first.
  setTimeout(() => URL.revokeObjectURL(href), 1000);
}
