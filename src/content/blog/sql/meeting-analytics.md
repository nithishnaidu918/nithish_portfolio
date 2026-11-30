---
title: "SQL from rows to meeting analytics"
description: "Understand table grain, joins, grouping, windows, indexes and transactions through one query."
category: "sql"
---

## What one row means

A meetings table has one row per meeting. An utterances table has one row per spoken segment. Its meeting_id refers to the parent meeting. This difference in grain determines what a count means. Joining a meeting to five segments produces five rows containing the same meeting ID.

```sql
SELECT m.id, COUNT(u.id) AS segments
FROM meetings AS m
LEFT JOIN utterances AS u ON u.meeting_id = m.id
GROUP BY m.id
ORDER BY segments DESC, m.id;
```

For two meetings with three and zero segments, the counts are three and zero. The left join keeps a row for the empty meeting and fills the child columns with NULL. COUNT(u.id) skips that NULL. COUNT(*) counts the retained row and would report one.

## Filtering before and after aggregation

WHERE restricts input rows. HAVING restricts completed groups. For meetings with at least three segments, HAVING COUNT(u.id) >= 3 expresses the intended condition. To count only English segments while preserving empty meetings, place the language condition inside the join's ON clause. A WHERE comparison against the child language would discard the NULL-filled row.

## Windows preserve detail

```sql
SELECT meeting_id, id, started_at,
       ROW_NUMBER() OVER (
           PARTITION BY meeting_id ORDER BY started_at, id
       ) AS position
FROM utterances;
```

Each segment remains visible. Partitioning restarts the counter for each meeting. The ID breaks ties between equal timestamps. A window is useful for identifying the first speaker or measuring the gap to the previous segment with LAG.

## Storage and consistency

An index on (meeting_id, started_at) can help the database find a meeting's segments in time order. It consumes space and adds work to writes. An execution plan shows whether the database actually uses it. When an import creates a meeting and its segments, a transaction makes the writes succeed or roll back together. A unique source segment ID makes retries detectable and prevents duplicate transcript rows.
