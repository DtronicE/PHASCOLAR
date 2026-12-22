import type { BookChapter } from './bookTypes';

export const PART_CLEAN_PYTHON: BookChapter[] = [
  {
    id: 'ch07-comprehensions',
    partId: 'clean-python',
    number: 7,
    title: 'Comprehensions & Iteration',
    subtitle: 'Writing concise, readable transformations with comprehensions, enumerate, and zip.',
    startPage: 24,
    endPage: 27,
    readingMinutes: 12,
    topics: ['list comprehensions', 'dict comprehensions', 'enumerate()', 'zip()', 'sorted key'],
    blocks: [
      {
        type: 'prose',
        id: 'ch7-intro',
        heading: 'Comprehensions for clear transformations',
        markdown: `
Once you are comfortable with \`for\` loops, **comprehensions** let you build a new list or dictionary in one expressive line. They shine when transforming or filtering values without mutating the original list.
`.trim(),
      },
      {
        type: 'code',
        id: 'ch7-comp',
        label: 'Example 7.1 — List and dictionary comprehensions',
        prompt: 'Adjust the filter condition (> 0) or double each value instead of squaring.',
        starterCode: `numbers = [-3, 1, 4, -1, 5, 9]
positives = [n for n in numbers if n > 0]
squares = {n: n * n for n in positives}

print("Positives:", positives)
print("Squares:", squares)`,
      },
      {
        type: 'prose',
        id: 'ch7-iter-prose',
        heading: 'Pairing indexes and sequences',
        markdown: `
Avoid manual index counters whenever Python gives you a clearer tool:

- \`enumerate(items, start=1)\` pairs each position with its value.
- \`zip(a, b)\` walks through two lists side by side.
- \`any()\` and \`all()\` test whether at least one or every item passes a rule.
- \`sorted(items, key=...)\` orders records by any property you choose.
`.trim(),
      },
      {
        type: 'code',
        id: 'ch7-iter',
        label: 'Example 7.2 — enumerate(), zip(), and custom sorting',
        prompt: 'Try changing the key function to sort by name instead of score.',
        starterCode: `students = ["Lin", "Omar", "Priya"]
scores = [86, 94, 79]

for rank, (name, score) in enumerate(zip(students, scores), start=1):
    print(f"{rank}. {name} — {score}")

ranked = sorted(zip(students, scores), key=lambda pair: pair[1], reverse=True)
print("Highest first:", ranked)
print("Everyone passed (>= 70)?", all(s >= 70 for s in scores))`,
      },
      {
        type: 'code',
        id: 'ch7-exercise',
        label: 'Exercise 7.3 — Extract long words in uppercase',
        prompt: 'Use a list comprehension to keep words longer than 4 letters, converted to uppercase.',
        isExercise: true,
        starterCode: `words = ["book", "python", "run", "chapter", "code", "loops"]

# Build a list comprehension filtering len(w) > 4 and calling w.upper()
selected = []

print("Selected:", selected)`,
        hint: 'Write: selected = [w.upper() for w in words if len(w) > 4]',
        solutionCode: `words = ["book", "python", "run", "chapter", "code", "loops"]

selected = [w.upper() for w in words if len(w) > 4]

print("Selected:", selected)`,
      },
    ],
  },
  {
    id: 'ch08-errors-testing',
    partId: 'clean-python',
    number: 8,
    title: 'Errors, Testing & Debugging',
    subtitle: 'Handling unexpected input gracefully and checking your logic with assertions.',
    startPage: 28,
    endPage: 30,
    readingMinutes: 11,
    topics: ['try / except', 'else / finally', 'raise', 'assert', 'debugging'],
    blocks: [
      {
        type: 'prose',
        id: 'ch8-intro',
        heading: 'Recovering safely with try and except',
        markdown: `
Errors are normal feedback, not failure. When converting user text or dividing numbers, wrap the risky step in \`try / except\` and catch the **specific** error you expect—such as \`ValueError\` or \`ZeroDivisionError\`—so real bugs are never hidden silently.
`.trim(),
      },
      {
        type: 'code',
        id: 'ch8-try',
        label: 'Example 8.1 — Safe number parsing',
        prompt: 'Add a non-numeric entry like "twelve" to raw_values and run again.',
        starterCode: `def parse_int(text):
    try:
        return int(text.strip())
    except ValueError:
        return None

raw_values = ["42", " 7 ", "oops", "100"]
parsed = [parse_int(item) for item in raw_values]
print("Parsed:", parsed)`,
      },
      {
        type: 'prose',
        id: 'ch8-assert-prose',
        heading: 'Checking assumptions with assert',
        markdown: `
A quick \`assert condition, "message"\` line verifies that a function returns what you expect across normal and edge cases. Writing two or three small assertions right after a function saves time when you change code later.
`.trim(),
      },
      {
        type: 'code',
        id: 'ch8-exercise',
        label: 'Exercise 8.2 — Safe division helper',
        prompt: 'Finish safe_divide(a, b) so dividing by zero returns None instead of crashing.',
        isExercise: true,
        starterCode: `def safe_divide(a, b):
    # Wrap a / b in try/except ZeroDivisionError
    return a / b

assert safe_divide(10, 2) == 5
assert safe_divide(9, 0) is None
print("All checks passed!")`,
        hint: 'Write:\ntry:\n    return a / b\nexcept ZeroDivisionError:\n    return None',
        solutionCode: `def safe_divide(a, b):
    try:
        return a / b
    except ZeroDivisionError:
        return None

assert safe_divide(10, 2) == 5
assert safe_divide(9, 0) is None
print("All checks passed!")`,
      },
    ],
  },
  {
    id: 'ch09-text-data',
    partId: 'clean-python',
    number: 9,
    title: 'Text, CSV & JSON Data',
    subtitle: 'Reading structured records, parsing tables, and saving data cleanly as JSON.',
    startPage: 31,
    endPage: 34,
    readingMinutes: 13,
    topics: ['StringIO', 'csv.DictReader', 'json.dumps()', 'json.loads()'],
    blocks: [
      {
        type: 'prose',
        id: 'ch9-intro',
        heading: 'Parsing CSV tables',
        markdown: `
Many real datasets arrive as **CSV** (comma-separated values). Python's built-in \`csv.DictReader\` turns every row into a neat dictionary keyed by the column names in the header line. Here we use \`io.StringIO\` so you can experiment with table reading right inside the page.
`.trim(),
      },
      {
        type: 'code',
        id: 'ch9-csv',
        label: 'Example 9.1 — Reading rows with csv.DictReader',
        prompt: 'Add a fourth book line to table_text and rerun to update the total pages.',
        starterCode: `import csv
import io

table_text = """title,pages
Python Basics,120
Clean Loops,85
Mini Projects,140"""

reader = csv.DictReader(io.StringIO(table_text))
rows = list(reader)
total_pages = sum(int(row["pages"]) for row in rows)

for row in rows:
    print(f"{row['title']}: {row['pages']} pages")
print("Total pages:", total_pages)`,
      },
      {
        type: 'prose',
        id: 'ch9-json-prose',
        heading: 'Serializing nested data with JSON',
        markdown: `
When you need to save or share nested dictionaries and lists, **JSON** is the standard plain-text format. Use \`json.dumps(data, indent=2)\` to turn Python objects into readable text, and \`json.loads(text)\` to turn that text back into Python objects.
`.trim(),
      },
      {
        type: 'code',
        id: 'ch9-exercise',
        label: 'Exercise 9.2 — Round-trip a JSON record',
        prompt: 'Convert profile to JSON text with json.dumps, then parse it back with json.loads.',
        isExercise: true,
        starterCode: `import json

profile = {"name": "Nora", "completed": [1, 2, 3], "goal_minutes": 25}

# Replace the placeholders using json.dumps and json.loads
text = ""
restored = {}

print("JSON text:")
print(text)
print("Restored goal:", restored.get("goal_minutes"))`,
        hint: 'Write:\ntext = json.dumps(profile, indent=2)\nrestored = json.loads(text)',
        solutionCode: `import json

profile = {"name": "Nora", "completed": [1, 2, 3], "goal_minutes": 25}

text = json.dumps(profile, indent=2)
restored = json.loads(text)

print("JSON text:")
print(text)
print("Restored goal:", restored.get("goal_minutes"))`,
      },
    ],
  },
];
