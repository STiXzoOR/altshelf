---
'@altshelf/core': patch
---

A size that no number holds exactly is read as no size. It was kept, and a database that stores it as an integer could
not read the row again.
