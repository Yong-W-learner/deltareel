# Maintainer invitations

Drafts for one-to-one outreach. Use a contact channel the project provides. Keep the first message short and attach the relevant offline example or screenshot. Ask once and allow a week for a response. If a project has a designated discussion channel, use it only when appropriate and with approval. The fixture data in the demo comes from our reproduction.

Attachments are ready for [bat](../prototype/bat-preview.png), [ripgrep](../prototype/ripgrep-preview.png) and [uv](../prototype/uv-preview.png). The [offline index](../prototype/cases.html) links to English versions. Send both HTML files together if you send the index. Include the [reply form](feedback.md) after the maintainer agrees to try the example.

## bat · @Amilliox, with release placement confirmed by @keith-hall

**Could you try a short comparison of bat cache --help?**

Hi @Amilliox, I tried the change from #3837 using the Windows builds of bat v0.26.1 and v0.27.0. The older tagged build reports an unexpected argument and exits 2 on my setup, while v0.27.0 shows help and exits 0. The PR mentions an earlier exit code of 1. Could you confirm what baseline you tested? I put my two runs into a small offline comparison.

Would you spend two minutes checking whether it explains the change accurately? If you already have the same case in a test or CI log, would you be willing to share the two redacted outputs and exit codes? If the comparison holds up, would a small image with a source link be useful next to this item on a release page or in the docs? If someone else owns that decision, a pointer would help.

The before/after data and the placement question are separate. A quick “we only need the changelog line” would also help. [Change #3837](https://github.com/sharkdp/bat/pull/3837)

## ripgrep · @BurntSushi, with @codedeviate as an optional reproduction reviewer

**Would a six-line before-and-after help explain ripgrep #3593?**

Hi @BurntSushi, I used the six-line file from #3593 with ripgrep 15.2.0 and 16.0.0 on Windows. I made a short offline comparison that lets readers inspect the source lines. The part I want to check is whether readers see that `3-foo` is context in the new output.

Would you be open to sharing the two redacted outputs from a test run or platform you prefer, with version and exit status? If the example is accurate, would you use an image or short linked comparison under the 16.0.0 bugfix entry, or for a similar change in a future release? I'd like to know if the existing three-line text example already does the job.

[Reproduction #3593](https://github.com/BurntSushi/ripgrep/issues/3593)

## uv · @EliteTK

**Trying a release example for the uv pip help cleanup**

Hi @EliteTK, I compared the Windows builds of uv 0.13.16 and 0.13.17 for #23951. In the offline demo, a click jumps to the old `--upgrade-group` help lines. The example covers `pip install --help`.

Would you be willing to share a redacted before/after help snapshot from your own workflow, or point me to a test fixture that already has it? Would you suggest using a comparison like this for a release item or docs update? A sentence from the changelog might already be enough for this particular fix. If so, I'd be interested in the kind of change where an example would earn its space, and whom to ask about release placement.

[Change #23951](https://github.com/astral-sh/uv/pull/23951)

## Follow-up candidates

**Basic Memory · @phernandez.** In #2037 you documented a test where a piped CLI command prints an arrow under a Windows-style encoding. Would you be able to share redacted before/after stdout, stderr and exit codes from that test or an equivalent small fixture? Would you consider including a short before/after beside the UTF-8 fix in the release notes, or is a support-doc example a better fit? [PR #2037](https://github.com/basicmachines-co/basic-memory/pull/2037)

**GitLab CLI · Jay McCure.** Could we try the v1.140.0 warning for local config host keys with a minimal config that uses a dummy host? I'm looking for the same command's stderr and exit status from both versions. Would a small example fit glab's release notes or the existing docs/demo workflow? [Warning change](https://gitlab.com/gitlab-org/cli/-/commit/d15a25f5fedc676f240b8e0b12a8e8d438ebdf27)

**clap · @epage.** I'm studying whether CLI projects can use their existing output snapshots as examples for release notes. Would you point to one recent change affecting help or diagnostics, and say whether two redacted outputs already exist? If a comparison is usable, where would you put it? [Output testing discussion](https://github.com/clap-rs/clap/discussions/4500)

**Snapbox · @epage.** Do you know a downstream CLI fixture that preserves the command, stdout, stderr and expected status across two refs? I'd like to check how much work it takes to turn the fixture into an external-facing example. This is a format review and should be combined with the clap conversation when possible. [Snapbox](https://github.com/assert-rs/snapbox)

**lazydolt · @aspiers.** You document how to re-record the demo with VHS. If you are actively updating it, is there a recent change where comparing the actual text from two builds would help, or does it need the full TUI recording? The SQL server port and PID display is one possible example. [Demo repository](https://github.com/aspiers/lazydolt)

