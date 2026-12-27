# Design

## Context

See `proposal.md` for motivation. Constraints that shape the approach:

- `id-token: write` applies to a whole job, not to a step.
- The workflow grants `contents`, `issues`, and `pull-requests` write access by default.
  A job without its own `permissions` inherits all three.
- The npm trusted publisher is tied to this repository and the filename `release.yml`,
  with no environment. Its fields cannot be edited, only deleted and recreated.
- release-please tags the merge commit of the release pull request. If the `release` job
  fails on that commit, a later push can create the release. That run checks out the later
  commit, not the tagged one.
- `npm publish` on a directory runs `prepublishOnly` (`npm run verify`) and `prepack`
  (`npm run build`). `npm pack` runs `prepack`, even with `--dry-run`.

Checked before this was written:

| Check | Result |
| --- | --- |
| CI log of `verify:build` | `prepack` rebuilds `dist/` after `test:dist` and `verify:cjs` |
| `npm pack --ignore-scripts`, with and without `--dry-run` | `dist/` is left as it was |
| `npm publish ./package/*.tgz --dry-run`, no `package.json` in the directory | Passes with public access and runs no scripts |
| The same command with no tarball | Fails with `ENOENT` |
| The same command with two tarballs | Fails with `EUSAGE` |
| The same command with a version already on npm | Fails, so dry runs need an unpublished version |

The dry runs used npm 11.19.1. They do not test sign-in to npm.

## Goals / Non-Goals

**Goals:**
- Keep the code that runs with publishing permission small enough to read in full.
- Build once per release, and publish that build.

**Non-Goals:**
- Protecting the build itself. Code that runs in `build` can still change the tarball.
- Testing trusted publishing with the new jobs before the first real release.

## Decisions

**Two jobs, with the tarball as the only handover.**

| Job | Permissions | Does |
| --- | --- | --- |
| `release` | unchanged | unchanged, plus a `sha` output |
| `build` | `contents: read` | check the released commit, checkout, `npm ci`, `npm run verify`, `npm pack --ignore-scripts`, upload |
| `publish` | `id-token: write` | set up Node.js, download, `npm publish` |

`build` needs `release` and keeps today's `release_created` condition. `publish` needs
`build`, so GitHub skips it when `build` fails or is skipped. `build` sets its
permissions explicitly, because it would otherwise inherit write access.
*Alternative:* keep one job and pass `--ignore-scripts` to `npm publish`. `npm ci` and
`verify` would still run in the job that can request the identity.
*Alternative:* a separate workflow file for publishing. It would need a new trusted
publisher.

**Build only the released commit.** `release` exposes release-please's `sha` output, the
commit it tagged. The first step of `build` fails if that differs from `github.sha` or is
empty, before any dependency is installed.
*Alternative:* check out the tag. Provenance records the commit that triggered the run, so
it would name a commit that was not built.

**Pack without scripts, and stop `verify:build` from rebuilding.** `npm pack` gets
`--ignore-scripts` in `build`, and so does the dry run in `verify:build`. Both are needed:
either one alone would still rebuild `dist/` after the tests.
*Alternative:* run the built-package tests again after packing. It is slower and still
publishes a second build.

**Download into `package/`, and publish from outside it.** npm reads `.npmrc` from the
directory it runs in. A subdirectory keeps anything unexpected in the artifact from
configuring npm. `./package/*.tgz` needs the leading `./`, because npm can read
`package/name` as a GitHub repository. Both steps name the artifact `npm-package`. Without
a name, the tarball's path would change if the run ever had a second artifact.

**Fail when the tarball count is wrong.** The upload uses `if-no-files-found: error`, and
npm rejects more than one tarball.

**Use the GitHub-maintained artifact actions.** `actions/upload-artifact@v7` and
`actions/download-artifact@v8` are the current majors and follow the major-tag style of
the other workflows. Downloading an artifact from the same run needs no extra permission,
and the download fails if the artifact's digest does not match.

**Keep `prepublishOnly` and `prepack`.** The workflow no longer uses them, but they
still protect a publish or pack run by hand.

**Rely on automatic provenance.** In npm's source, provenance is turned on after sign-in,
based on the visibility of the repository and the package. It does not depend on
publishing a directory or a tarball. The first release confirms this.

## Compatibility

The published files, exports, and declared ranges stay the same. One metadata field is
lost: npm no longer records `gitHead`, because the package is published from a tarball.
Provenance still records the commit.

No collection is renamed, so no data migration is needed. Plugin registration order and
repeated registration are not affected, because runtime code does not change.

Contributors see one difference: `npm run verify` builds once instead of twice.

## Risks / Trade-offs

- [The new publish path is first tested by a real release] → Merge this just before a
  release with no library changes, and watch that release.
- [A workflow bug appears after the release exists on GitHub. Re-running uses the
  workflow from the original commit, so a fix on `master` does not reach that run] → Fix
  the workflow and ship the next patch version. npm skips the failed one, as it did 2.0.1.
  Merge the fix with a type that has a changelog section, such as `fix(release)`. A `ci`
  commit alone does not open a release pull request.
- [The `release` job fails on the release merge] → If the GitHub release does not exist
  yet, re-run that job before merging anything else. If it already exists, re-running does
  not publish it, so ship the next patch version. The same applies if a later push creates
  the release, because `build` then fails.
- [npm is briefly unavailable] → Use "Re-run failed jobs". Only `publish` runs again,
  with the tarball already built. Do not use "Re-run all jobs": `release` would find that
  the release already exists, so `build` and `publish` should be skipped and the run would
  pass without publishing.
- [Someone later adds a checkout or install to `publish`] → A comment in the job and a
  rule in `AGENTS.md` say why it must not have one.

## Migration Plan

1. Merge this change as `ci(release)`, before the next release pull request. The `ci` type
   has no changelog section, so it does not change the proposed version.
2. Check the run from that merge. It is valid, and `build` and `publish` are skipped.
3. Merge the release pull request and watch the run.
4. Check the version, publisher, and provenance on npm.

To roll back, revert the workflow change and the `AGENTS.md` rule together, because the
restored job would break that rule. The trusted publisher settings stay valid,
because the filename does not change.
