# language: en
@issue-2
Feature: Exit fees
  The fee of a stay follows the rate table of the car park:
  - A stay of up to 30 minutes is free. A longer stay is charged from its entry.
  - The stay is charged in hours counted from the entry; a part of an hour counts as a full hour.
  - Each hour costs €2.50, or €1 when it starts between 22:00 and 07:00.
  - The hours that start on one calendar day cost €20 at most; the days add up.
  - A lost ticket costs €30, whatever the stay.
  Times are local times of the car park (PARKING_TIMEZONE).

  Scenario Outline: The first 30 minutes are free, and only when the stay is not longer
    Given plate "1234ABC" entered at "<entry>"
    And it is now "<exit>"
    When the exit fee of plate "1234ABC" is calculated
    Then the fee is "<fee>"

    Examples:
      | entry            | exit             | fee   |
      | 2026-12-05 09:00 | 2026-12-05 09:30 | €0.00 |
      | 2026-12-05 09:00 | 2026-12-05 09:31 | €2.50 |
      | 2026-12-05 09:00 | 2026-12-05 10:10 | €5.00 |

  Scenario Outline: A part of an hour is charged as a full hour, at day or night rate
    Given plate "1234ABC" entered at "<entry>"
    And it is now "<exit>"
    When the exit fee of plate "1234ABC" is calculated
    Then the fee is "<fee>"

    Examples:
      | entry            | exit             | fee   |
      | 2026-12-05 09:00 | 2026-12-05 10:00 | €2.50 |
      | 2026-12-05 09:00 | 2026-12-05 11:01 | €7.50 |
      | 2026-12-05 00:10 | 2026-12-05 00:50 | €1.00 |
      | 2026-12-05 23:00 | 2026-12-06 01:30 | €3.00 |

  Scenario Outline: An hour that crosses 22:00 or 07:00 costs the rate of its start
    Given plate "1234ABC" entered at "<entry>"
    And it is now "<exit>"
    When the exit fee of plate "1234ABC" is calculated
    Then the fee is "<fee>"

    Examples:
      | entry            | exit             | fee   |
      | 2026-12-05 21:45 | 2026-12-05 22:40 | €2.50 |
      | 2026-12-05 06:20 | 2026-12-05 07:15 | €1.00 |
      | 2026-12-05 21:30 | 2026-12-05 23:00 | €3.50 |
      | 2026-12-05 06:30 | 2026-12-05 08:00 | €3.50 |

  Scenario Outline: Each calendar day costs €20 at most, and the days add up
    Given plate "1234ABC" entered at "<entry>"
    And it is now "<exit>"
    When the exit fee of plate "1234ABC" is calculated
    Then the fee is "<fee>"

    Examples:
      | entry            | exit             | fee    |
      | 2026-12-05 08:00 | 2026-12-05 18:00 | €20.00 |
      | 2026-12-04 20:00 | 2026-12-05 12:00 | €26.50 |
      | 2026-12-04 08:00 | 2026-12-05 18:00 | €40.00 |

  Scenario Outline: A lost ticket costs €30, whatever the stay
    Given plate "1234ABC" entered at "<entry>"
    And it is now "<exit>"
    When the exit fee of plate "1234ABC" is calculated with the ticket lost
    Then the fee is "€30.00"

    Examples:
      | entry            | exit             |
      | 2026-12-05 09:00 | 2026-12-05 09:10 |
      | 2026-12-02 10:00 | 2026-12-05 10:00 |
