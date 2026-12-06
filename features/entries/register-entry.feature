# language: en
@issue-1
Feature: Register a vehicle entry
  So that each exit can be charged from its entry,
  the booth staff register the plate of each vehicle that enters the car park.

  Background:
    Given I am on the entry screen

  Scenario: Register the entry of a vehicle
    When I register the entry of plate "1234ABC"
    Then I see that plate "1234ABC" entered at the current time
    And the plate field is empty and ready for the next vehicle

  Scenario: The plate is saved in one form however it is typed
    When I register the entry of plate "1234 abc"
    Then I see that plate "1234ABC" entered at the current time

  Scenario: A vehicle already inside cannot enter again
    Given plate "5678DEF" is already inside
    When I register the entry of plate "5678 def"
    Then I see that plate "5678DEF" is already inside
    And no new entry is registered for plate "5678DEF"

  @issue-2
  Scenario: A vehicle that has left can enter again
    Given plate "5678DEF" has entered and its exit was charged
    When I register the entry of plate "5678DEF"
    Then I see that plate "5678DEF" entered at the current time

  Scenario Outline: An invalid plate is not registered
    When I register the entry of plate "<plate>"
    Then I see that the plate is not valid
    And the plate field keeps "<plate>" so I can correct it

    Examples:
      | plate   |
      |         |
      | 12#4ABC |
