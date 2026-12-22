import type { BookChapter } from './bookTypes';

export const PART_MASTERY: BookChapter[] = [
  {
    id: 'ch10-classes-objects',
    partId: 'mastery',
    number: 10,
    title: 'Classes & Objects',
    subtitle: 'Bundling related data and behavior into clear, self-contained blueprints.',
    startPage: 35,
    endPage: 38,
    readingMinutes: 14,
    topics: ['class', '__init__', 'self', 'methods', '__repr__'],
    blocks: [
      {
        type: 'prose',
        id: 'ch10-intro',
        heading: 'Designing a blueprint with class',
        markdown: `
When several variables and functions always travel together—like a reading log, a bank account, or a recipe—a **class** groups them into one clean object. \`__init__\` sets up starting attributes on \`self\`, and **methods** describe what the object can do.
`.trim(),
      },
      {
        type: 'code',
        id: 'ch10-class',
        label: 'Example 10.1 — A ReadingLog class',
        prompt: 'Call log.add_pages(...) one more time and see remaining_pages() update.',
        starterCode: `class ReadingLog:
    def __init__(self, title, total_pages):
        self.title = title
        self.total_pages = total_pages
        self.pages_read = 0

    def add_pages(self, count):
        self.pages_read = min(self.total_pages, self.pages_read + count)

    def remaining_pages(self):
        return self.total_pages - self.pages_read

    def __repr__(self):
        return f"ReadingLog({self.title!r}, {self.pages_read}/{self.total_pages})"

log = ReadingLog("PHASCOLAR", 45)
log.add_pages(15)
log.add_pages(10)
print(log)
print("Pages left:", log.remaining_pages())`,
      },
      {
        type: 'code',
        id: 'ch10-exercise',
        label: 'Exercise 10.2 — Add a withdraw method',
        prompt: 'Finish withdraw(self, amount) so it subtracts only when enough balance is available.',
        isExercise: true,
        starterCode: `class Wallet:
    def __init__(self, balance=0):
        self.balance = balance

    def deposit(self, amount):
        if amount > 0:
            self.balance += amount

    def withdraw(self, amount):
        # Subtract amount and return True if 0 < amount <= self.balance, else return False
        return False

w = Wallet(50)
w.deposit(25)
print("Withdraw 40:", w.withdraw(40), "Balance:", w.balance)
print("Withdraw 100:", w.withdraw(100), "Balance:", w.balance)`,
        hint: 'Check: if 0 < amount <= self.balance:\n    self.balance -= amount\n    return True\nreturn False',
        solutionCode: `class Wallet:
    def __init__(self, balance=0):
        self.balance = balance

    def deposit(self, amount):
        if amount > 0:
            self.balance += amount

    def withdraw(self, amount):
        if 0 < amount <= self.balance:
            self.balance -= amount
            return True
        return False

w = Wallet(50)
w.deposit(25)
print("Withdraw 40:", w.withdraw(40), "Balance:", w.balance)
print("Withdraw 100:", w.withdraw(100), "Balance:", w.balance)`,
      },
    ],
  },
  {
    id: 'ch11-stdlib-problem-solving',
    partId: 'mastery',
    number: 11,
    title: 'Standard Library & Habits',
    subtitle: 'Reusing battle-tested tools built right into Python and breaking down problems.',
    startPage: 39,
    endPage: 41,
    readingMinutes: 11,
    topics: ['math', 'statistics', 'collections.Counter', 'datetime', 'decomposition'],
    blocks: [
      {
        type: 'prose',
        id: 'ch11-intro',
        heading: 'Batteries included',
        markdown: `
Before writing a helper from scratch, check Python's built-in **standard library**. Modules such as \`statistics\`, \`math\`, \`datetime\`, and \`collections.Counter\` solve common problems cleanly in one or two readable lines.
`.trim(),
      },
      {
        type: 'code',
        id: 'ch11-stdlib',
        label: 'Example 11.1 — statistics, Counter, and datetime',
        prompt: 'Change the session lengths or tags to inspect the updated summary.',
        starterCode: `from collections import Counter
from datetime import date
import statistics

minutes = [15, 25, 20, 30, 25, 35]
tags = ["loops", "lists", "loops", "functions", "loops", "lists"]

print("Date:", date.today().isoformat())
print("Average:", round(statistics.mean(minutes), 1), "min")
print("Median:", statistics.median(minutes), "min")
print("Most common tag:", Counter(tags).most_common(1)[0])`,
      },
      {
        type: 'prose',
        id: 'ch11-habits-prose',
        heading: 'How to break down any new problem',
        markdown: `
1. **State the inputs and outputs** in one plain sentence before typing code.
2. **Solve a tiny example by hand** so you can recognize a correct answer immediately.
3. **Split work into small named functions**—each doing one clear job.
4. **Verify an edge case** such as an empty list, zero, or duplicate entry.
`.trim(),
      },
      {
        type: 'code',
        id: 'ch11-exercise',
        label: 'Exercise 11.2 — Top two categories with Counter',
        prompt: 'Use Counter(categories).most_common(2) to print the two most frequent items.',
        isExercise: true,
        starterCode: `from collections import Counter

categories = ["food", "books", "transit", "food", "books", "food", "coffee"]

# Replace [] with Counter(categories).most_common(2)
top_two = []

for label, count in top_two:
    print(f"{label}: {count}")`,
        hint: 'Write: top_two = Counter(categories).most_common(2)',
        solutionCode: `from collections import Counter

categories = ["food", "books", "transit", "food", "books", "food", "coffee"]

top_two = Counter(categories).most_common(2)

for label, count in top_two:
    print(f"{label}: {count}")`,
      },
    ],
  },
  {
    id: 'ch12-capstone',
    partId: 'mastery',
    number: 12,
    title: 'Capstone: Expense Tracker',
    subtitle: 'Bringing variables, loops, dictionaries, classes, validation, and JSON together.',
    startPage: 42,
    endPage: 45,
    readingMinutes: 16,
    topics: ['mini-project', 'classes', 'dictionaries', 'validation', 'json', 'assertions'],
    blocks: [
      {
        type: 'prose',
        id: 'ch12-intro',
        markdown: `
Every concept you learned across Parts I–III comes together in one small, genuinely useful program: a **Personal Expense Tracker** that validates new entries, totals spending by category, finds the largest expense, exports clean JSON, and verifies itself with assertions.

Take your time reading each method before clicking **Run**. Then finish the exercise by adding a budget check that reports whether total spending is within your monthly limit.
`.trim(),
      },
      {
        type: 'code',
        id: 'ch12-capstone-cell',
        label: 'Capstone Project 12.1 — Personal Expense Tracker',
        prompt: 'Add your own expenses at the bottom and complete is_within_budget(self, limit).',
        isExercise: true,
        starterCode: `import json

class ExpenseTracker:
    def __init__(self):
        self.entries = []

    def add(self, title, category, amount):
        if amount <= 0:
            raise ValueError("Amount must be greater than zero.")
        self.entries.append({
            "title": title.strip(),
            "category": category.strip().lower(),
            "amount": round(float(amount), 2),
        })

    def total(self):
        return round(sum(item["amount"] for item in self.entries), 2)

    def totals_by_category(self):
        summary = {}
        for item in self.entries:
            cat = item["category"]
            summary[cat] = round(summary.get(cat, 0.0) + item["amount"], 2)
        return summary

    def largest(self):
        if not self.entries:
            return None
        return max(self.entries, key=lambda item: item["amount"])

    def is_within_budget(self, limit):
        # Return True when self.total() is less than or equal to limit
        return False

    def to_json(self):
        return json.dumps(self.entries, indent=2)


tracker = ExpenseTracker()
tracker.add("Python workbook", "books", 18.50)
tracker.add("Bus pass", "transit", 32.00)
tracker.add("Groceries", "food", 44.25)
tracker.add("Notebook & pens", "books", 9.75)

print(f"Total spent: \${tracker.total():.2f}")
print("By category:", tracker.totals_by_category())
print("Largest item:", tracker.largest())
print("Within \$120 budget?", tracker.is_within_budget(120))
print("JSON snapshot:\\n" + tracker.to_json())`,
        hint: 'Inside is_within_budget, return self.total() <= limit.',
        solutionCode: `import json

class ExpenseTracker:
    def __init__(self):
        self.entries = []

    def add(self, title, category, amount):
        if amount <= 0:
            raise ValueError("Amount must be greater than zero.")
        self.entries.append({
            "title": title.strip(),
            "category": category.strip().lower(),
            "amount": round(float(amount), 2),
        })

    def total(self):
        return round(sum(item["amount"] for item in self.entries), 2)

    def totals_by_category(self):
        summary = {}
        for item in self.entries:
            cat = item["category"]
            summary[cat] = round(summary.get(cat, 0.0) + item["amount"], 2)
        return summary

    def largest(self):
        if not self.entries:
            return None
        return max(self.entries, key=lambda item: item["amount"])

    def is_within_budget(self, limit):
        return self.total() <= limit

    def to_json(self):
        return json.dumps(self.entries, indent=2)


tracker = ExpenseTracker()
tracker.add("Python workbook", "books", 18.50)
tracker.add("Bus pass", "transit", 32.00)
tracker.add("Groceries", "food", 44.25)
tracker.add("Notebook & pens", "books", 9.75)

assert tracker.total() == 104.50
assert tracker.is_within_budget(120) is True
assert tracker.is_within_budget(100) is False

print(f"Total spent: \${tracker.total():.2f}")
print("By category:", tracker.totals_by_category())
print("Largest item:", tracker.largest())
print("Within \$120 budget?", tracker.is_within_budget(120))
print("JSON snapshot:\\n" + tracker.to_json())`,
      },
      {
        type: 'prose',
        id: 'ch12-outro',
        heading: 'You finished the full Python path',
        markdown: `
From your very first \`print()\` line to building and validating a class-backed Expense Tracker with JSON export, you now have the core foundation of Python.

Use **Export progress** in the top bar to save a copy of your solutions, or click **Save PDF** to keep a clean reading copy of the book.
`.trim(),
      },
    ],
  },
];
