Hi @Amilliox, I made a small interactive before/after for the `bat cache --help` fix in #3837. On the official Windows x86-64 builds, v0.26.1 reports an unexpected argument and exits 2, while v0.27.0 prints help and exits 0. The PR mentions an earlier exit code of 1. Do you remember which baseline produced that result?

[English offline case and short feedback form](https://gist.github.com/Yong-W-learner/5799db29dab8d14ed16bc7a33d831835). Download `bat-offline.html` and open it locally. A short reply here is also fine.

- If you have a test or CI capture, would you share the two redacted outputs for the same command, with the versions, OS, stdout, stderr and exit statuses? An existing public test is enough.
- Would a small image with a source link be worth including beside the help fix in the [v0.27.0 release notes](https://github.com/sharkdp/bat/releases/tag/v0.27.0), or in a future release? If you can picture a spot, which one and who should review it? If the existing line is enough, that helps too.
