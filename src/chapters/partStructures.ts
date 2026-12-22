import type { BookChapter } from './bookTypes';

export const PART_STRUCTURES: BookChapter[] = [
  {
    id: 'ch04-lists-tuples',
    partId: 'structures',
    number: 4,
    title: 'Lists & Tuples',
    subtitle: 'Ordering collections, slicing ranges, and grouping fixed values safely.',
    startPage: 12,
    endPage: 15,
    readingMinutes: 12,
    topics: ['lists', 'indexing', 'slicing', 'append / pop', 'tuples', 'unpacking'],
    blocks: [
      {
        type: 'prose',
        id: 'ch4-intro',
        heading: 'Mutable lists',
        markdown: `
A **list** holds an ordered sequence of items inside square brackets \`[...]\`. Positions start at index \`0\`, and negative indexes like \`-1\` count from the end. Because lists are mutable, you can add items with \`.append()\`, remove them with \`.pop()\`, or sort them cleanly.
`.trim(),
      },
      {
        type: 'code',
        id: 'ch4-lists',
        label: 'Example 4.1 — Working with a list',
        prompt: 'Add another item to tasks and watch the last element and slice change.',
        starterCode: `tasks = ["outline chapter", "write examples", "proofread"]
tasks.append("export copy")

print("First:", tasks[0])
print("Last:", tasks[-1])
print("Middle two:", tasks[1:3])
print("Sorted:", sorted(tasks))`,
      },
      {
        type: 'prose',
        id: 'ch4-tuples-prose',
        heading: 'Fixed tuples and unpacking',
        markdown: `
A **tuple** uses parentheses \`(...)\` and cannot be modified after creation. That makes it ideal for records whose shape should stay constant, such as coordinates, dates, or a pair of values returned by a function. **Unpacking** assigns each item to its own variable on one readable line.
`.trim(),
      },
      {
        type: 'code',
        id: 'ch4-tuples',
        label: 'Example 4.2 — Unpacking tuples',
        prompt: 'Add a third city tuple to locations and rerun the box.',
        starterCode: `locations = [
    ("Lisbon", 38.7, -9.1),
    ("Nairobi", -1.3, 36.8),
]

for city, lat, lon in locations:
    print(f"{city}: ({lat}, {lon})")`,
      },
      {
        type: 'code',
        id: 'ch4-exercise',
        label: 'Exercise 4.3 — Top three scores',
        prompt: 'Sort scores from highest to lowest and slice the first three values.',
        isExercise: true,
        starterCode: `scores = [71, 95, 84, 60, 89, 77]

# Sort descending with sorted(scores, reverse=True) and take [:3]
top_three = []

print("Top three:", top_three)`,
        hint: 'Use: top_three = sorted(scores, reverse=True)[:3]',
        solutionCode: `scores = [71, 95, 84, 60, 89, 77]

top_three = sorted(scores, reverse=True)[:3]

print("Top three:", top_three)`,
      },
    ],
  },
  {
    id: 'ch05-dicts-sets',
    partId: 'structures',
    number: 5,
    title: 'Dictionaries & Sets',
    subtitle: 'Looking up data by name, counting items, and removing duplicates.',
    startPage: 16,
    endPage: 19,
    readingMinutes: 13,
    topics: ['dictionaries', '.get()', '.items()', 'frequency counts', 'sets'],
    blocks: [
      {
        type: 'prose',
        id: 'ch5-intro',
        heading: 'Key-value lookups with dictionaries',
        markdown: `
A **dictionary** maps unique keys to values inside curly braces \`{key: value}\`. Use \`.get(key, default)\` when a key might be missing so your program never crashes unexpectedly, and loop with \`.items()\` when you need both the key and its value.
`.trim(),
      },
      {
        type: 'code',
        id: 'ch5-dict',
        label: 'Example 5.1 — Reading and updating a dictionary',
        prompt: 'Try looking up a key that does not exist using .get().',
        starterCode: `book = {
    "title": "PHASCOLAR",
    "chapters": 12,
    "language": "Python",
}
book["edition"] = 1

print("Title:", book["title"])
print("Author:", book.get("author", "Unknown"))
for key, value in book.items():
    print(f"  {key}: {value}")`,
      },
      {
        type: 'prose',
        id: 'ch5-sets-prose',
        heading: 'Unique items with sets',
        markdown: `
A **set** stores unique values with no duplicates and makes overlap checks effortless: \`a & b\` finds items in both sets, \`a | b\` combines them, and \`a - b\` finds items only in \`a\`.
`.trim(),
      },
      {
        type: 'code',
        id: 'ch5-sets',
        label: 'Example 5.2 — Comparing sets',
        prompt: 'Change the topic lists to see overlap and differences update.',
        starterCode: `week_one = {"strings", "loops", "lists", "loops"}
week_two = {"lists", "dicts", "sets"}

print("Unique week 1:", sorted(week_one))
print("Repeated:", sorted(week_one & week_two))
print("New in week 2:", sorted(week_two - week_one))`,
      },
      {
        type: 'code',
        id: 'ch5-exercise',
        label: 'Exercise 5.3 — Word frequency counter',
        prompt: 'Count how many times each word appears in the list using a dictionary.',
        isExercise: true,
        starterCode: `words = ["read", "run", "read", "edit", "run", "read"]
counts = {}

for word in words:
    # Increase counts[word] by 1 using counts.get(word, 0) + 1
    pass

print("Counts:", counts)`,
        hint: 'Write: counts[word] = counts.get(word, 0) + 1 inside the loop.',
        solutionCode: `words = ["read", "run", "read", "edit", "run", "read"]
counts = {}

for word in words:
    counts[word] = counts.get(word, 0) + 1

print("Counts:", counts)`,
      },
    ],
  },
  {
    id: 'ch03-functions-lists',
    partId: 'structures',
    number: 6,
    title: 'Functions & Scope',
    subtitle: 'Packaging steps into reusable recipes with clean inputs and outputs.',
    startPage: 20,
    endPage: 23,
    readingMinutes: 12,
    topics: ['def', 'default arguments', 'return', 'docstrings', 'local scope'],
    blocks: [
      {
        type: 'prose',
        id: 'ch3-intro',
        heading: 'Writing reusable functions',
        markdown: `
A **function** is a named mini-program defined once with \`def\` and called whenever you need it. You can give parameters **default values** so callers can omit optional settings, and return multiple values by separating them with commas.

Variables created inside a function live in that function's **local scope**, which keeps separate parts of a program from accidentally overwriting each other.
`.trim(),
      },
      {
        type: 'code',
        id: 'ch3-function',
        label: 'Example 6.1 — Default arguments and return values',
        prompt: 'Call format_duration with a new minute count and inspect both outputs.',
        starterCode: `def format_duration(total_minutes, compact=True):
    """Convert a minute total into hours and minutes."""
    hours = total_minutes // 60
    minutes = total_minutes % 60
    if compact:
        return f"{hours}h {minutes}m"
    return f"{hours} hours, {minutes} minutes"

print(format_duration(95))
print(format_duration(140, compact=False))`,
      },
      {
        type: 'prose',
        id: 'ch3-practice-prose',
        heading: 'Summarizing a list cleanly',
        markdown: `
Python includes \`sum(values)\` to add a list of numbers and \`len(values)\` to count how many items it holds. Always guard against empty lists before dividing so your function stays safe on any input.
`.trim(),
      },
      {
        type: 'code',
        id: 'ch3-exercise',
        label: 'Exercise 6.2 — Average daily study time',
        prompt: 'Finish average_minutes(entries) using sum() and len().',
        isExercise: true,
        starterCode: `def average_minutes(entries):
    if len(entries) == 0:
        return 0
    # Return the sum divided by the number of entries
    return 0

week = [20, 35, 15, 30, 25]
avg = average_minutes(week)
print(f"Daily average: {avg:.1f} minutes")
print(f"Empty week: {average_minutes([])}")`,
        hint: 'Replace return 0 with: return sum(entries) / len(entries)',
        solutionCode: `def average_minutes(entries):
    if len(entries) == 0:
        return 0
    return sum(entries) / len(entries)

week = [20, 35, 15, 30, 25]
avg = average_minutes(week)
print(f"Daily average: {avg:.1f} minutes")
print(f"Empty week: {average_minutes([])}")`,
      },
    ],
  },
];
