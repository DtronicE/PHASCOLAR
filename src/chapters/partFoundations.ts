import type { BookChapter } from './bookTypes';

export const PART_FOUNDATIONS: BookChapter[] = [
  {
    id: 'ch01-hello-python',
    partId: 'foundations',
    number: 1,
    title: 'Hello, Python',
    subtitle: 'Printing messages, naming values, and writing your first small program.',
    startPage: 1,
    endPage: 3,
    readingMinutes: 8,
    topics: ['print()', 'variables', 'f-strings', 'arithmetic'],
    blocks: [
      {
        type: 'prose',
        id: 'ch1-intro',
        markdown: `
Python reads almost like plain English. Every line is an instruction that runs from top to bottom, which makes it a welcoming first language for notes, math, and small everyday tools.

You do not need to switch between a book and a separate program to try things out. Click **Run** inside any code box below to see what Python prints right on the page.
`.trim(),
      },
      {
        type: 'code',
        id: 'ch1-print',
        label: 'Example 1.1 — Your first line',
        prompt: 'Click Run, then change the greeting to anything you like and run it again.',
        starterCode: `print("Hello, reader!")
print("Learning Python right inside the page.")`,
      },
      {
        type: 'prose',
        id: 'ch1-variables-prose',
        heading: 'Storing values with variables',
        markdown: `
A **variable** gives a name to a piece of information so you can reuse it later. You create one with a single equals sign (\`=\`).

- Text is wrapped in quotes: \`"Maya"\`
- Whole numbers have no quotes: \`3\`
- Formatted text starts with \`f\` before the opening quote, letting you place variable names inside curly braces \`{...}\`.
`.trim(),
      },
      {
        type: 'code',
        id: 'ch1-variables',
        label: 'Example 1.2 — Variables and f-strings',
        prompt: 'Try changing the numbers and notice how total_pages updates automatically.',
        starterCode: `reader_name = "Maya"
chapters_read = 2
pages_per_chapter = 12

total_pages = chapters_read * pages_per_chapter
print(f"{reader_name} has read {total_pages} pages so far.")`,
      },
      {
        type: 'prose',
        id: 'ch1-practice-prose',
        heading: 'Try it yourself',
        markdown: `
Combine what you just saw to build a short reading goal summary. Replace the sample values with your own details, then calculate how many minutes you will spend reading in one week.

> Your edits save automatically in this browser so you can leave and come back anytime.
`.trim(),
      },
      {
        type: 'code',
        id: 'ch1-exercise',
        label: 'Exercise 1.3 — Weekly reading goal',
        prompt: 'Fill in weekly_minutes by multiplying daily_minutes by 7, then print the summary.',
        isExercise: true,
        starterCode: `name = "Alex"
topic = "Python"
daily_minutes = 15

# Replace 0 with a calculation using daily_minutes
weekly_minutes = 0

print(f"Name: {name}")
print(f"Topic: {topic}")
print(f"Weekly goal: {weekly_minutes} minutes")`,
        hint: 'Multiply daily_minutes by 7: weekly_minutes = daily_minutes * 7.',
        solutionCode: `name = "Alex"
topic = "Python"
daily_minutes = 15

weekly_minutes = daily_minutes * 7

print(f"Name: {name}")
print(f"Topic: {topic}")
print(f"Weekly goal: {weekly_minutes} minutes")`,
      },
    ],
  },
  {
    id: 'ch02-types-strings',
    partId: 'foundations',
    number: 2,
    title: 'Data Types & Strings',
    subtitle: 'Understanding numbers, text, true/false values, and everyday text cleanup.',
    startPage: 4,
    endPage: 7,
    readingMinutes: 12,
    topics: ['int', 'float', 'str', 'bool', 'slicing', 'string methods'],
    blocks: [
      {
        type: 'prose',
        id: 'ch2t-intro',
        heading: 'The four everyday types',
        markdown: `
Every value in Python has a **type** that tells Python what operations make sense on it:

- \`int\` — whole numbers like \`42\` or \`-7\`
- \`float\` — decimal numbers like \`3.14\` or \`0.5\`
- \`str\` — text (strings) like \`"notebook"\`
- \`bool\` — logical values, either \`True\` or \`False\`

You can always ask Python what type something is with \`type(value)\`, or convert between types with \`int()\`, \`float()\`, and \`str()\`.
`.trim(),
      },
      {
        type: 'code',
        id: 'ch2t-types',
        label: 'Example 2.1 — Inspecting and converting types',
        prompt: 'Run this box to compare whole numbers, decimals, text, and booleans.',
        starterCode: `age_text = "19"
age = int(age_text)
height = 1.72
is_student = True

print(type(age), age + 1)
print(type(height), height)
print(type(is_student), is_student)
print("Summary: " + str(age) + " years old")`,
      },
      {
        type: 'prose',
        id: 'ch2t-strings-prose',
        heading: 'Cleaning and slicing text',
        markdown: `
Real text is often messy—extra spaces, mixed capitalization, or comma-separated values. Strings include built-in **methods** such as \`.strip()\`, \`.lower()\`, \`.title()\`, \`.replace()\`, and \`.split()\`. You can also pull out part of a string with slice notation \`text[start:stop]\`.
`.trim(),
      },
      {
        type: 'code',
        id: 'ch2t-strings',
        label: 'Example 2.2 — Common string methods',
        prompt: 'Try changing raw_line or extracting a different slice.',
        starterCode: `raw_line = "   ada lovelace, mathematics   "
cleaned = raw_line.strip().title()
parts = cleaned.split(", ")

print("Cleaned:", cleaned)
print("Name:", parts[0])
print("Field:", parts[1])
print("First 3 letters:", parts[0][:3])`,
      },
      {
        type: 'code',
        id: 'ch2t-exercise',
        label: 'Exercise 2.3 — Build a clean username',
        prompt: 'Remove outer spaces, convert to lowercase, and replace spaces with underscores.',
        isExercise: true,
        starterCode: `full_name = "  Grace Hopper  "

# Chain .strip(), .lower(), and .replace(" ", "_")
username = full_name

print("Username:", username)`,
        hint: 'Try: username = full_name.strip().lower().replace(" ", "_")',
        solutionCode: `full_name = "  Grace Hopper  "

username = full_name.strip().lower().replace(" ", "_")

print("Username:", username)`,
      },
    ],
  },
  {
    id: 'ch02-decisions-loops',
    partId: 'foundations',
    number: 3,
    title: 'Decisions & Loops',
    subtitle: 'Choosing branches with if/else and repeating steps with for and while.',
    startPage: 8,
    endPage: 11,
    readingMinutes: 12,
    topics: ['if / elif / else', 'and / or / not', 'for', 'range()', 'while'],
    blocks: [
      {
        type: 'prose',
        id: 'ch2-intro',
        heading: 'Making choices with if, elif, and else',
        markdown: `
Programs become useful once they can respond differently depending on a value. An \`if\` statement checks a condition; \`elif\` checks a follow-up condition; and \`else\` handles everything remaining.

Notice the **indentation** (four spaces at the start of the line). Python uses indentation to show which lines belong inside each branch. Combine conditions with \`and\`, \`or\`, and \`not\`.
`.trim(),
      },
      {
        type: 'code',
        id: 'ch2-if-else',
        label: 'Example 3.1 — Weather suggestion',
        prompt: 'Change temperature to 12, then 26, and run each time to see the branch change.',
        starterCode: `temperature = 21
is_raining = False

if temperature >= 24 and not is_raining:
    print("Warm and clear — bring water.")
elif temperature >= 15:
    print("Mild day — a light jacket is enough.")
else:
    print("Chilly day — wear a coat.")`,
      },
      {
        type: 'prose',
        id: 'ch2-loops-prose',
        heading: 'Repeating work with for and while',
        markdown: `
Use a \`for\` loop to step through each item in a sequence (or use \`range(start, stop)\` to count numbers). Use a \`while\` loop when you want to keep going until a condition stops being true. Inside either loop, \`break\` stops early and \`continue\` skips to the next turn.
`.trim(),
      },
      {
        type: 'code',
        id: 'ch2-for-loop',
        label: 'Example 3.2 — for loops and range()',
        prompt: 'Change range(1, 5) to see how many study blocks print.',
        starterCode: `days = ["Monday", "Wednesday", "Friday"]
for day in days:
    print(f"{day}: Read one section and run its examples.")

total = 0
for n in range(1, 5):
    total += n
print("Sum of 1 through 4:", total)`,
      },
      {
        type: 'code',
        id: 'ch2-while',
        label: 'Example 3.3 — Counting down with while',
        prompt: 'Notice how remaining decreases on every pass so the loop always ends.',
        starterCode: `remaining = 3
while remaining > 0:
    print(f"Starting in {remaining}...")
    remaining -= 1
print("Ready!")`,
      },
      {
        type: 'code',
        id: 'ch2-exercise',
        label: 'Exercise 3.4 — Count passing scores',
        prompt: 'Complete the if check inside the loop so passing_count matches scores that are 70 or above.',
        isExercise: true,
        starterCode: `scores = [62, 74, 88, 69, 91, 70]
passing_count = 0

for score in scores:
    # Add an if statement checking whether score >= 70
    pass

print(f"Passing scores: {passing_count} out of {len(scores)}")`,
        hint: 'Inside the loop, write:\nif score >= 70:\n    passing_count += 1',
        solutionCode: `scores = [62, 74, 88, 69, 91, 70]
passing_count = 0

for score in scores:
    if score >= 70:
        passing_count += 1

print(f"Passing scores: {passing_count} out of {len(scores)}")`,
      },
    ],
  },
];
