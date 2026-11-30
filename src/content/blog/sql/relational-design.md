---
title: "How SQL represents relationships and missing information"
description: "Build a mental model of keys, constraints, normalization, subqueries and writes."
category: "sql"
---

## Tables describe different things

A meeting has many participants, and a participant can attend many meetings. Storing all participant names in a single text cell makes exact lookups and updates difficult. A membership table can store one meeting_id and one participant_id per attendance. A composite primary key prevents the same attendance from being inserted twice. Foreign keys connect those IDs to existing rows.

A task assigned to nobody yet can have a NULL owner. SQL distinguishes that from an empty owner name. The predicate owner_id IS NULL finds unassigned tasks. Comparing an ordinary value to NULL produces unknown, and WHERE keeps only rows where its condition is true.

## Existence, grouping and selection

```sql
SELECT m.id
FROM meetings AS m
WHERE EXISTS (
    SELECT 1
    FROM tasks AS t
    WHERE t.meeting_id = m.id AND t.owner_id IS NULL
);
```

This returns each meeting with at least one unassigned task. The inner query refers to the current outer meeting. Its selected constant is immaterial because EXISTS tests whether any row qualifies. Joining instead would return one row per matching task unless the result were grouped or deduplicated.

A common table expression gives an intermediate query a name. For example, one expression can calculate open-task counts per meeting and an outer query can rank meetings by that count. Naming intermediate steps helps keep the grain of each result visible.

## Writes must preserve the model

An update without a filtering condition applies to every row. An application assigning one task should identify the task and verify that the caller can modify its meeting. Bind parameters instead of constructing queries by concatenating text. A transaction lets dependent writes commit together. When two workers claim the same unassigned task, an update conditioned on owner_id IS NULL allows the affected-row count to reveal whether a worker actually acquired it.
