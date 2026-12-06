# language: en
@issue-3
Feature: See the vehicles inside
  So that the booth staff know how many vehicles are inside and can find the one they are about
  to charge, they see every vehicle inside the car park with its entry, the latest entry first.
  The list is read when the screen opens. Times are local times of the car park (PARKING_TIMEZONE).

  Scenario: See every vehicle inside, the latest entry first
    Given these vehicles entered:
      | plate   | entered at       |
      | 7788KLM | 2026-12-04 19:05 |
      | 2468GHJ | 2026-12-05 09:55 |
      | 4321BCD | 2026-12-05 08:40 |
    And plate "5678DEF" has entered and its exit was charged
    When I go to the screen of vehicles inside
    Then I see that 3 vehicles are inside
    And I see these vehicles inside, in this order:
      | plate   | entered at       |
      | 2468GHJ | 2026-12-05 09:55 |
      | 4321BCD | 2026-12-05 08:40 |
      | 7788KLM | 2026-12-04 19:05 |

  Scenario: Find a vehicle by part of its plate
    Given these vehicles entered:
      | plate   | entered at       |
      | 7788KLM | 2026-12-04 19:05 |
      | 4321BCD | 2026-12-05 08:40 |
      | 2468GHJ | 2026-12-05 09:55 |
    And I am on the screen of vehicles inside
    When I filter the vehicles inside by "21 b"
    Then I see these vehicles inside, in this order:
      | plate   | entered at       |
      | 4321BCD | 2026-12-05 08:40 |
    And I see that 3 vehicles are inside

  Scenario: No vehicle inside matches the filter
    Given these vehicles entered:
      | plate   | entered at       |
      | 7788KLM | 2026-12-04 19:05 |
      | 4321BCD | 2026-12-05 08:40 |
    And I am on the screen of vehicles inside
    When I filter the vehicles inside by "0000ZZZ"
    Then I see that no vehicle inside matches "0000ZZZ"
    And I see that 2 vehicles are inside

  Scenario: A vehicle shows in the list from its entry until its exit is charged
    Given plate "7788KLM" entered at "2026-12-04 19:05"
    And I am on the entry screen
    When I register the entry of plate "1234ABC"
    And I go to the screen of vehicles inside
    Then I see that 2 vehicles are inside
    And plate "1234ABC" is the first vehicle inside, entered at the current time
    When the exit of plate "1234ABC" is charged
    And I go to the screen of vehicles inside
    Then I see that 1 vehicle is inside
    And plate "1234ABC" is not in the list of vehicles inside

  Scenario: No vehicle is inside
    Given plate "5678DEF" has entered and its exit was charged
    When I go to the screen of vehicles inside
    Then I see that no vehicle is inside
