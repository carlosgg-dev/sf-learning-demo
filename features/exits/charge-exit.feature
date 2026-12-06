# language: en
@issue-2
Feature: Charge a vehicle exit
  So that each driver pays what the rate table says, without mistakes made by hand,
  the booth staff look up the fee of a vehicle by its plate and charge its exit.
  Times are local times of the car park (PARKING_TIMEZONE).

  Background:
    Given plate "1234ABC" entered at "2026-12-05 09:10"

  Scenario: Charge the exit of a vehicle
    Given it is now "2026-12-05 11:00"
    And I am on the exit screen
    When I look up the exit of plate "1234 abc"
    Then I see that plate "1234ABC" entered at "2026-12-05 09:10" and has to pay "€5.00"
    When I charge the exit
    Then I see that the exit of plate "1234ABC" is charged with "€5.00"
    And the plate field is empty and ready for the next vehicle
    And plate "1234ABC" is no longer inside

  Scenario: A lost ticket costs a fixed fee
    Given it is now "2026-12-05 11:00"
    And I am on the exit screen
    When I look up the exit of plate "1234ABC"
    And I mark the ticket as lost
    Then I see that plate "1234ABC" entered at "2026-12-05 09:10" and has to pay "€30.00"
    When I charge the exit
    Then I see that the exit of plate "1234ABC" is charged with "€30.00"

  Scenario: The fee rises while the exit is being charged
    Given it is now "2026-12-05 10:05"
    And I am on the exit screen
    And I look up the exit of plate "1234ABC"
    And I see that plate "1234ABC" entered at "2026-12-05 09:10" and has to pay "€2.50"
    And it is now "2026-12-05 10:15"
    When I charge the exit
    Then I see that the fee of plate "1234ABC" is now "€5.00" and the exit is not charged yet
    When I charge the exit
    Then I see that the exit of plate "1234ABC" is charged with "€5.00"

  Scenario: A vehicle that is not inside cannot be charged
    Given I am on the exit screen
    When I look up the exit of plate "0000ZZZ"
    Then I see that plate "0000ZZZ" is not inside
    And nothing is charged

  Scenario Outline: An invalid plate is not looked up
    Given I am on the exit screen
    When I look up the exit of plate "<plate>"
    Then I see that the plate is not valid
    And the plate field keeps "<plate>" so I can correct it

    Examples:
      | plate   |
      |         |
      | 12#4ABC |
