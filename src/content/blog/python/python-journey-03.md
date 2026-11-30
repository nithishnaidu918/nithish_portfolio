---
title: "Classes, instances and object state in Python"
description: "Learning Python classes, objects, attributes, methods, inheritance, modules, and the standard library."
date: "2026-09-12"
category: "Python"
tags: ["Python", "Classes", "Objects", "OOP", "Inheritance", "Modules"]
---


A **class** is a blueprint for creating objects.

A class can define:

- **Attributes** → data
- **Methods** → behavior

---

## 1. Creating a Class

```python
Use the `class` keyword.
class Car:
    pass
```

Create objects from the class:

```python
car1 = Car()
car2 = Car()
```

car1 and car2 are instances of Car.

Mental model
Class
  ↓
Blueprint
  ↓
Instances
  ↓
car1, car2, car3...

## 2. The __init__() Method

__init__() is a special method that runs automatically when an instance is created.

```python
class Dog:
    def __init__(self, name, age):
        self.name = name
        self.age = age
```

When we create:

```python
my_dog = Dog("Willie", 6)
```

Python initializes the object with:

name → Willie
age  → 6

## 3. The self Parameter

self refers to the current instance.

```python
self.name = name
self.age = age
```

This stores data inside that particular object.

We use self constantly when working with classes.

## 4. Creating Instances

Create an instance:

```python
my_dog = Dog("Willie", 6)
```

Access its attributes:

```python
print(my_dog.name)
print(my_dog.age)
```

Output:

Willie
6

## 5. Attributes

An attribute is data stored inside an instance.

```python
class Dog:
    def __init__(self, name, age):
        self.name = name
        self.age = age
```

Here:

self.name
self.age

are attributes.

For:

```python
my_dog = Dog("Willie", 6)
```

we have:

my_dog.name → "Willie"
my_dog.age  → 6

## 6. Methods

A method is a function defined inside a class.

```python
class Dog:
    def sit(self):
        print("The dog is sitting.")
```

sit() is a method.

Call it using:

```python
my_dog.sit()
Remember
Attribute
→ stores data
```

Method
→ performs an action

## 7. Working with Classes and Instances

A class can contain both attributes and methods.

```python
class Dog:
```

```python
def __init__(self, name, age):
        self.name = name
        self.age = age
```

```python
def sit(self):
        print(f"{self.name} is sitting.")
```

```python
def roll_over(self):
        print(f"{self.name} rolled over!")
```

Create an instance:

```python
my_dog = Dog("Willie", 6)
```

Call methods:

```python
my_dog.sit()
my_dog.roll_over()
```

Output:

Willie is sitting.
Willie rolled over!

## 8. Multiple Instances

One class can create many independent objects.

```python
my_dog = Dog("Willie", 6)
your_dog = Dog("Lucy", 3)
```

Each object has its own data:

```python
print(my_dog.name)
print(your_dog.name)
```

Output:

Willie
Lucy

The objects share the class definition but have their own instance data.

## 9. Default Attributes

An attribute can have a default value.

```python
class Car:
```

```python
def __init__(self, make, model):
        self.make = make
        self.model = model
        self.odometer_reading = 0
```

Create a car:

```python
my_car = Car("Toyota", "Camry")
```

```python
print(my_car.odometer_reading)
```

Output:

0

Every new car starts with an odometer value of 0.

## 10. Modifying an Attribute

You can directly modify an attribute:

```python
my_car.odometer_reading = 100
```

But it is often better to provide a method for related behavior.

```python
class Car:
```

```python
def __init__(self, make, model):
        self.make = make
        self.model = model
        self.odometer_reading = 0
```

```python
def read_odometer(self):
        print(f"This car has {self.odometer_reading} miles.")
```

Call:

```python
my_car.read_odometer()
```

## 11. Updating an Attribute Through a Method

Create a method to update the attribute:

```python
class Car:
```

```python
def __init__(self, make, model):
        self.make = make
        self.model = model
        self.odometer_reading = 0
```

```python
def update_odometer(self, mileage):
        self.odometer_reading = mileage
```

Then:

```python
my_car.update_odometer(500)
```

```python
print(my_car.odometer_reading)
```

Output:

500

## 12. Inheritance

Inheritance allows one class to inherit attributes and methods from another class.

Parent class:

```python
class Car:
```

```python
def __init__(self, make, model):
        self.make = make
        self.model = model
```

```python
def describe(self):
        print(f"{self.make} {self.model}")
```

Child class:

```python
class ElectricCar(Car):
    pass
```

ElectricCar inherits from Car.

Now:

```python
my_tesla = ElectricCar("Tesla", "Model 3")
```

```python
my_tesla.describe()
```

The describe() method comes from Car.

## 13. Parent and Child Classes

Terminology:

Car
 ↓
Parent class / superclass
 ↓
ElectricCar
 ↓
Child class / subclass

This:

```python
class ElectricCar(Car):
```

means:

Create ElectricCar based on Car.

## 14. Adding Attributes to a Child Class

A child class can have additional attributes.

```python
class ElectricCar(Car):
```

```python
def __init__(self, make, model):
        super().__init__(make, model)
        self.battery_size = 75
```

Now:

```python
my_tesla = ElectricCar("Tesla", "Model 3")
```

```python
print(my_tesla.make)
print(my_tesla.model)
print(my_tesla.battery_size)
```

Output:

Tesla
Model 3
75

## 15. super()

super() is used to call functionality from the parent class.

super().__init__(make, model)

This means:

Call the parent class's __init__() method.

Conceptually:

```python
ElectricCar.__init__()
        ↓
super()
        ↓
Car.__init__()
        ↓
make + model initialized
        ↓
ElectricCar adds battery_size
```

## 16. Adding Methods to a Child Class

A child class can have its own methods.

```python
class ElectricCar(Car):
```

```python
def __init__(self, make, model):
        super().__init__(make, model)
        self.battery_size = 75
```

```python
def describe_battery(self):
        print(f"This car has a {self.battery_size}-kWh battery.")
```

Now the object can use both:

Car methods
+
ElectricCar methods

Example:

```python
my_tesla.describe()
my_tesla.describe_battery()
```

## 17. Overriding Methods

A child class can provide its own version of a parent method.

Parent:

```python
class Car:
```

```python
def fill_gas_tank(self):
        print("Filling the gas tank.")
```

Child:

```python
class ElectricCar(Car):
```

```python
def fill_gas_tank(self):
        print("This car doesn't need a gas tank.")
```

Now:

```python
my_tesla.fill_gas_tank()
```

Output:

This car doesn't need a gas tank.

The child method overrides the parent method.

## 18. Importing Classes

As programs grow, classes can be separated into modules.

```python
car.py
class Car:
```

```python
def __init__(self, make, model):
        self.make = make
        self.model = model
```

```python
def describe(self):
        print(f"{self.make} {self.model}")
```

Another file can import it.

```python
my_cars.py
from car import Car
```

```python
my_car = Car("Toyota", "Camry")
```

```python
my_car.describe()
```

This keeps projects organized.

## 19. Importing Multiple Classes

If a module contains multiple classes:

```python
class Car:
    pass
```

```python
class ElectricCar(Car):
    pass
```

You can import both:

```python
from car import Car, ElectricCar
```

Then:

```python
my_car = Car("Toyota", "Camry")
my_tesla = ElectricCar("Tesla", "Model 3")
```

## 20. Importing an Entire Module

You can import the complete module:

```python
import car
```

Then access the class through the module:

```python
my_car = car.Car("Toyota", "Camry")
```

This makes it clear where Car came from.

## 21. Python Standard Library

Python comes with many useful modules that don't need to be installed separately.

This collection is called the Python Standard Library.

```python
Random numbers
from random import randint
```

```python
number = randint(1, 10)
```

```python
print(number)
Files and directories
from pathlib import Path
```

```python
path = Path("data.txt")
Dates and times
from datetime import datetime
```

```python
now = datetime.now()
```

```python
print(now)
```

Some useful modules:

random       → random numbers
math         → mathematical functions
datetime     → dates and times
pathlib      → files and directories
json         → JSON data
os           → operating-system functionality
sys          → Python/runtime information
collections  → specialized data structures
re           → regular expressions

## 22. Complete Class Example

```python
class Car:
```

```python
def __init__(self, make, model):
        self.make = make
        self.model = model
        self.odometer_reading = 0
```

```python
def describe(self):
        print(f"{self.make} {self.model}")
```

```python
def read_odometer(self):
        print(f"Odometer: {self.odometer_reading} miles")
```

```python
class ElectricCar(Car):
```

```python
def __init__(self, make, model):
        super().__init__(make, model)
        self.battery_size = 75
```

```python
def describe_battery(self):
        print(f"Battery: {self.battery_size} kWh")
```

Create an instance:

```python
my_tesla = ElectricCar("Tesla", "Model 3")
```

Inherited methods:

```python
my_tesla.describe()
my_tesla.read_odometer()
```

Child method:

```python
my_tesla.describe_battery()
```

Output:

Tesla Model 3
Odometer: 0 miles
Battery: 75 kWh

## 23. Class Cheat Sheet

```python
Class
class Dog:
```

→ Blueprint for objects.

```python
Instance
my_dog = Dog(...)
```

→ Object created from a class.

```python
Constructor
def __init__(self):
```

→ Initializes an instance.

Attribute
self.name

→ Stores data.

```python
Method
def sit(self):
```

→ Defines behavior.

```python
Inheritance
class ElectricCar(Car):
```

→ Child inherits from parent.

Parent initialization
super().__init__(...)

→ Calls the parent initializer.

Module
car.py

→ Python file containing reusable code.

```python
Import
from car import Car
```

→ Makes a class available in another file.

## 24. The Core Class Mental Model

CLASS
  ↓
Blueprint
  ↓
Attributes + Methods
  ↓
Create instance
  ↓
Object

Example:

Dog
│
├── name        ← attribute
├── age         ← attribute
│
├── sit()       ← method
└── roll_over() ← method

Then:

Dog class
   ↓
 ┌───────┬───────┬───────┐
 ↓       ↓       ↓
Dog 1   Dog 2   Dog 3

Each instance has its own data while sharing the class's behavior.

## 25. Important Distinctions

## Attribute vs Method

Attribute
→ stores data

Method
→ performs an action

## Class vs Instance

Class
→ blueprint

Instance
→ object created from the blueprint

## Parent vs Child

Parent class
→ provides reusable functionality

Child class
→ inherits and can extend or override it

## Module vs Class

Module
→ Python file containing reusable code

Class
→ blueprint for creating objects

## 26. Reading From a File

```python
Python can read text files using `Path`.
from pathlib import Path
```

```python
path = Path("pi_digits.txt")
contents = path.read_text()
```

```python
print(contents)
Key idea
Path()
  ↓
Locate file
  ↓
read_text()
  ↓
Read contents
```

## 27. Using Path

pathlib provides a modern way to work with file paths.

```python
from pathlib import Path
```

```python
path = Path("pi_digits.txt")
```

path represents the location of the file.

```python
contents = path.read_text()
```

reads the file contents.

## 28. Reading Line by Line

If we want to process each line separately:

```python
lines = path.read_text().splitlines()
```

```python
for line in lines:
    print(line)
```

splitlines() converts the file contents into a list of lines.

## 29. Working With File Contents

read_text() returns a string, so we can use normal string methods.

```python
from pathlib import Path
```

```python
path = Path("hello.txt")
contents = path.read_text()
```

```python
print(contents.upper())
```

Output:

HELLO PYTHON

## 30. Removing Extra Whitespace

Files may contain a newline at the end.

```python
contents = path.read_text().rstrip()
```

rstrip() removes whitespace from the right side.

Example:

"Hello Python\n"

becomes:

"Hello Python"

## 31. Writing to a File

Use write_text() to write data.

```python
from pathlib import Path
```

```python
path = Path("programming.txt")
```

```python
path.write_text("I love Python!")
```

If the file doesn't exist, Python creates it.

## 32. Writing Multiple Lines

Use \n for a new line.

```python
from pathlib import Path
```

```python
contents = "Python\nJava\nC++\n"
```

```python
path = Path("languages.txt")
path.write_text(contents)
```

The file contains:

Python
Java
C++

## 33. Important write_text() Warning

If the file already exists:

```python
path.write_text("New content")
```

the previous contents are replaced.

So:

Python
Java
C++

becomes:

New content

## 34. Encoding

You can explicitly specify the encoding.

```python
contents = path.read_text(encoding="utf-8")
```

and:

```python
path.write_text("Hello", encoding="utf-8")
```

UTF-8 is a common choice for text files.

## 35. Exceptions

An exception is an error that occurs while a program is running.

Example:

```python
print(5 / 0)
```

produces:

ZeroDivisionError

Another example:

int("hello")

produces:

ValueError

And:

```python
numbers = [1, 2, 3]
print(numbers[10])
```

produces:

IndexError

## 36. try and except

We can handle exceptions using try and except.

```python
try:
    # code that might fail
except:
    # handle the error
```

Example:

```python
try:
    print(5 / 0)
except ZeroDivisionError:
    print("You can't divide by zero.")
```

Instead of crashing, the program handles the error.

## 37. Handling ValueError

Suppose the user must enter a number:

```python
age = int(input("How old are you? "))
```

If they enter:

twenty

Python raises ValueError.

We can handle it:

```python
try:
    age = int(input("How old are you? "))
except ValueError:
    print("Please enter a number.")
```

## 38. else With Exceptions

else runs only when no exception occurs.

```python
try:
    age = int(input("How old are you? "))
except ValueError:
    print("Please enter a number.")
else:
    print(f"You are {age} years old.")
```

Flow:

try
 ↓
Success? ── YES → else
   │
   NO
   ↓
except

## 39. finally

finally runs whether an exception occurs or not.

```python
try:
    print(10 / 2)
except ZeroDivisionError:
    print("Can't divide by zero.")
finally:
    print("Finished.")
```

Output:

5.0
Finished.

finally is useful for operations that must happen regardless of success or failure, such as cleanup.

## 40. Handling File Errors

Trying to read a missing file produces FileNotFoundError.

```python
from pathlib import Path
```

```python
path = Path("missing.txt")
```

```python
try:
    contents = path.read_text()
except FileNotFoundError:
    print("The file doesn't exist.")
```

Now the program handles the error instead of crashing.

## 41. pass

Sometimes we intentionally want to ignore an error.

```python
try:
    contents = path.read_text()
except FileNotFoundError:
    pass
```

pass means:

Do nothing.

Be careful with this because silently ignoring errors can make debugging harder.

## 42. Storing Data

Programs often need data to survive after the program ends.

Program running
      ↓
User enters data
      ↓
Program closes
      ↓
Data still exists

A simple approach is storing data in a file.

A common format for structured data is JSON.

## 43. JSON

JSON stands for:

JavaScript Object Notation

It is commonly used for storing and exchanging structured data.

Example:

{
    "name": "Nithish",
    "age": 21,
    "skills": ["Python", "Machine Learning"]
}

Python provides the json module:

```python
import json
```

## 44. Python Dictionary → JSON

Suppose we have:

```python
import json
```

```python
user = {
    "name": "Nithish",
    "age": 21,
    "skills": ["Python", "ML"]
}
```

Convert it to a JSON string:

```python
json_data = json.dumps(user)
```

```python
print(json_data)
```

## 45. Saving JSON to a File

```python
from pathlib import Path
import json
```

```python
user = {
    "name": "Nithish",
    "age": 21,
    "skills": ["Python", "ML"]
}
```

```python
path = Path("user.json")
```

```python
contents = json.dumps(user)
path.write_text(contents)
```

Now the data is stored in user.json.

## 46. Reading JSON Data

```python
from pathlib import Path
import json
```

```python
path = Path("user.json")
```

```python
contents = path.read_text()
user = json.loads(contents)
```

```python
print(user)
```

Flow:

```python
JSON file
   ↓
read_text()
   ↓
JSON string
   ↓
json.loads()
   ↓
Python dictionary
```

## 47. Important JSON Functions

There are four important functions:

```python
Function	Purpose
json.dumps()	Python object → JSON string
json.loads()	JSON string → Python object
json.dump()	Python object → JSON file
json.load()	JSON file → Python object
Memory trick
dumps → string
loads → string
```

dump → file
load → file

## 48. Practical JSON Example

Save a favorite number:

```python
from pathlib import Path
import json
```

```python
number = 42
```

```python
path = Path("favorite_number.json")
```

```python
contents = json.dumps(number)
path.write_text(contents)
```

Later, read it:

```python
contents = path.read_text()
number = json.loads(contents)
```

```python
print(f"Your favorite number is {number}.")
```

Output:

Your favorite number is 42.

The value survives after the program ends because it was stored in a file.

## 49. Combining Exceptions + JSON

Real programs often combine file handling, JSON, and exceptions.

```python
from pathlib import Path
import json
```

```python
path = Path("user.json")
```

```python
try:
    contents = path.read_text()
    user = json.loads(contents)
except FileNotFoundError:
    user = {
        "name": "Nithish",
        "age": 21
    }
```

```python
path.write_text(json.dumps(user))
else:
    print("Loaded saved data.")
```

```python
print(user)
```

This pattern allows a program to:

Try loading saved data
Handle a missing file
Create default data
Save the data
Reuse it later

## 50. File + Exception Cheat Sheet

```python
Read
from pathlib import Path
```

```python
path = Path("data.txt")
contents = path.read_text()
Read lines
lines = path.read_text().splitlines()
Write
path.write_text("Hello")
Handle errors
try:
    ...
except SomeError:
    ...
Run only on success
try:
    ...
except:
    ...
else:
    ...
Always execute
finally:
    ...
JSON
json.dumps()
json.loads()
json.dump()
json.load()
```

## 51. Why Testing?

Suppose we have:

```python
def get_formatted_name(first, last):
    return f"{first} {last}"
```

We could manually test it:

```python
print(get_formatted_name("Nithish", "Ch"))
```

But imagine having 100 functions.

Manually checking everything becomes inefficient.

Automated tests allow us to quickly verify that existing functionality still works after code changes.

## 52. unittest

Python provides a built-in testing framework called unittest.

```python
import unittest
```

No additional installation is required.

A test class usually inherits from:

unittest.TestCase

Example:

```python
class NamesTestCase(unittest.TestCase):
    ...
```

## 53. Testing a Function

Suppose we have:

```python
name_function.py
def get_formatted_name(first, last):
    return f"{first} {last}"
```

We can create:

```python
test_name_function.py
import unittest
```

```python
from name_function import get_formatted_name
```

```python
class NamesTestCase(unittest.TestCase):
```

```python
def test_first_last_name(self):
        result = get_formatted_name("Nithish", "Ch")
        self.assertEqual(result, "Nithish Ch")
```

If the test passes:

.
----------------------------------------------------------------------
Ran 1 test

OK

OK means the test passed.

## 54. Understanding a Test

```python
Import unittest
import unittest
```

Provides Python's testing tools.

```python
Import the function
from name_function import get_formatted_name
```

This is the function we want to test.

```python
Create a test class
class NamesTestCase(unittest.TestCase):
```

This gives the class testing functionality.

```python
Create a test method
def test_first_last_name(self):
```

Test methods normally start with:

test_

This tells unittest that the method is a test.

## 55. assertEqual()

One of the most important assertions is:

```python
self.assertEqual(actual, expected)
```

Example:

```python
self.assertEqual(result, "Nithish Ch")
```

The test checks:

Actual result
     ↓
"Nithish Ch"

Expected result
     ↓
"Nithish Ch"

↓

Equal?
  ↓
 PASS

If the values are different, the test fails.

## 56. A Failing Test

Suppose we write:

```python
self.assertEqual(result, "Nithish Kumar")
```

But the function returns:

Nithish Ch

The test fails.

This is useful because the test tells us that the actual behavior doesn't match our expectation.

## 57. Testing Multiple Cases

We can test different inputs:

```python
class NamesTestCase(unittest.TestCase):
```

```python
def test_first_last_name(self):
        result = get_formatted_name("Nithish", "Ch")
        self.assertEqual(result, "Nithish Ch")
```

```python
def test_another_name(self):
        result = get_formatted_name("Rahul", "Kumar")
        self.assertEqual(result, "Rahul Kumar")
```

Now we have two independent tests.

## 58. Testing Variations

Suppose our function supports an optional middle name:

```python
def get_formatted_name(first, last, middle=""):
    if middle:
        return f"{first} {middle} {last}"
    else:
        return f"{first} {last}"
```

We should test both cases:

```python
def test_first_last_name(self):
    result = get_formatted_name("Nithish", "Ch")
    self.assertEqual(result, "Nithish Ch")
```

```python
def test_first_middle_last_name(self):
    result = get_formatted_name("Nithish", "Ch", "Kumar")
    self.assertEqual(result, "Nithish Kumar Ch")
Testing principle
```

Test the normal case and important variations.

## 59. Testing a Class

We can also test classes.

Example:

```python
class AnonymousSurvey:
```

```python
def __init__(self, question):
        self.question = question
        self.responses = []
```

```python
def show_question(self):
        print(self.question)
```

```python
def store_response(self, new_response):
        self.responses.append(new_response)
```

We want to verify that responses are stored correctly.

## 60. Creating a Class Test

```python
import unittest
```

```python
from survey import AnonymousSurvey
```

```python
class TestAnonymousSurvey(unittest.TestCase):
```

```python
def test_store_single_response(self):
        question = "What language did you first learn?"
```

```python
survey = AnonymousSurvey(question)
```

```python
survey.store_response("Python")
```

```python
self.assertIn("Python", survey.responses)
```

This checks whether "Python" was successfully stored.

## 61. assertIn()

assertIn() checks whether a value exists inside a collection.

```python
self.assertIn("Python", survey.responses)
```

For example:

```python
survey.responses = ["Python"]
```

Then:

"Python" ∈ survey.responses

is true, so the test passes.

## 62. Testing Multiple Responses

We can test several responses:

```python
def test_store_three_responses(self):
    question = "What language did you first learn?"
```

```python
survey = AnonymousSurvey(question)
```

```python
responses = ["Python", "Java", "C++"]
```

```python
for response in responses:
        survey.store_response(response)
```

```python
for response in responses:
        self.assertIn(response, survey.responses)
```

This verifies that all three responses were stored.

## 63. setUp()

When multiple tests need the same setup, we can use setUp().

Instead of repeatedly creating:

```python
survey = AnonymousSurvey(question)
```

we can prepare it once per test.

```python
class TestAnonymousSurvey(unittest.TestCase):
```

```python
def setUp(self):
        question = "What language did you first learn?"
        self.survey = AnonymousSurvey(question)
```

```python
def test_store_single_response(self):
        self.survey.store_response("Python")
```

```python
self.assertIn("Python", self.survey.responses)
```

## 64. How setUp() Works

setUp() runs before each test method.

Test 1
  ↓
setUp()
  ↓
test_store_single_response()

Test 2
  ↓
setUp()
  ↓
test_store_three_responses()

Each test receives a fresh object.

This helps keep tests independent from each other.

## 65. Important Assertion Methods

assertEqual()

Checks equality.

```python
self.assertEqual(actual, expected)
```

Example:

```python
self.assertEqual(2 + 2, 4)
assertNotEqual()
```

Checks that values are different.

```python
self.assertNotEqual(2 + 2, 5)
assertTrue()
```

Checks whether something is True.

```python
self.assertTrue(age >= 18)
assertFalse()
```

Checks whether something is False.

```python
self.assertFalse(age < 18)
assertIn()
```

Checks whether an item exists.

```python
self.assertIn("Python", languages)
assertNotIn()
```

Checks whether an item does not exist.

```python
self.assertNotIn("Ruby", languages)
assertIsNone()
```

Checks for None.

```python
self.assertIsNone(result)
assertIsNotNone()
```

Checks that a value isn't None.

```python
self.assertIsNotNone(result)
```

## 66. Test Naming

Test names should clearly describe what they test.

Good:

```python
def test_store_single_response(self):
```

Good:

```python
def test_user_can_add_item(self):
```

Less useful:

```python
def test1(self):
```

A good test name should tell us what behavior is being tested.

## 67. Why Testing Matters

Consider an AI application:

Data preprocessing
      ↓
Feature engineering
      ↓
Model
      ↓
Prediction
      ↓
API

If we change preprocessing, we might accidentally break another part of the system.

With automated tests:

Change code
    ↓
Run tests
    ↓
PASS → behavior still works
FAIL → investigate

Testing gives us confidence when modifying code.

## 68. Good Testing Principles

A good test should generally:

```python
1. Test one behavior
def test_store_single_response(self):
```

Focus on one specific behavior.

2. Be repeatable

Running the test multiple times should give consistent results.

3. Be independent

One test shouldn't depend on another test.

4. Be clear

When a test fails, it should be easy to understand what behavior broke.

## 69. Complete Mental Model

TESTING
                     │
          ┌──────────┴──────────┐
          ↓                     ↓
     Test function          Test class
          ↓                     ↓
      unittest              unittest
          ↓                     ↓
      TestCase              TestCase
          ↓                     ↓
   test_method()             setUp()
          ↓                     ↓
   assertions              test_method()
                                ↓
                            assertions

## 70. Core Syntax

```python
import unittest
```

```python
class MyTestCase(unittest.TestCase):
```

```python
def setUp(self):
        # prepare test data
        pass
```

```python
def test_something(self):
        # run code
        # check result
        self.assertEqual(actual, expected)
```
