# Sheets

A sheet is a JSON file listing problems in a recommended order. Adding a sheet needs no backend work, which makes it a good first contribution.

## Format

```json
{
  "slug": "blind75",
  "name": "Blind 75",
  "author": "Credit the original author here",
  "source_url": "https://...",
  "items": [
    {
      "key": "two-sum",
      "title": "Two Sum",
      "url": "https://leetcode.com/problems/two-sum/",
      "platform": "leetcode",
      "topic": "arrays",
      "difficulty": "easy"
    }
  ]
}
```

## Rules

- Titles, links, topic and difficulty only. Never copy problem statements or editorials.
- `key` must be unique inside the sheet and never change once published (user progress is stored against it).
- Check that every link opens before you submit.
- Credit the sheet's author and link to the original.
