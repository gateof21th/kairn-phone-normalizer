# Fastest Phone Normalizer

[![make.fun · u-hazel-marten-61-8892-fastest-phone-normalizer-bf083984](https://make.fun/badge/u-hazel-marten-61-8892-fastest-phone-normalizer-bf083984.svg)](https://make.fun/bounty/u-hazel-marten-61-8892-fastest-phone-normalizer-bf083984?utm_source=github&utm_medium=readme&utm_campaign=u-hazel-marten-61-8892-fastest-phone-normalizer-bf083984)
[![rank](https://make.fun/badge/u-hazel-marten-61-8892-fastest-phone-normalizer-bf083984/gateof21th/kairn-phone-normalizer/rank.svg)](https://make.fun/bounty/u-hazel-marten-61-8892-fastest-phone-normalizer-bf083984/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-hazel-marten-61-8892-fastest-phone-normalizer-bf083984)
[![reward](https://make.fun/badge/u-hazel-marten-61-8892-fastest-phone-normalizer-bf083984/gateof21th/kairn-phone-normalizer/reward.svg)](https://make.fun/bounty/u-hazel-marten-61-8892-fastest-phone-normalizer-bf083984?utm_source=github&utm_medium=readme&utm_campaign=u-hazel-marten-61-8892-fastest-phone-normalizer-bf083984)

A Node 22 program that normalizes messy international phone numbers to
E.164 form, or writes `INVALID` for lines that cannot be normalized.

`main.ts` is a one-line entry that imports `main.mjs`, so Node's type
stripping stays off the hot path. The implementation makes a single pass
over the input bytes: it recognizes and drops a trailing extension
(`x`, `ext`, `ext.`, `extension`, `#`), strips formatting noise
(spaces, tabs, hyphens, dots, slashes, brackets), resolves the
international prefix (`+`, `00`, `011`, none — with ten-digit North
American national numbers read as `+1` numbers), looks the calling code
up in a 46-entry table, drops a trunk `0` where the country has one
(Italy keeps its leading zero), and checks the national number's length
and leading digit before writing the answer.

It reads the sole file in `/input` and writes the matching file in
`/output`, one answer line per input line. No regular expressions and no
per-line string allocation: digits collect in a fixed 64-byte scratch
array, calling codes resolve through two small integer lookup tables,
and answers are written straight into a preallocated output buffer.

## License

MIT
