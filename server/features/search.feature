Feature: Search
  Searching returns YouTube's results without a single advert, page after page.

  Scenario: A query returns videos and no ads
    Given a started Clearplay server
    When I search for "lofi hip hop"
    Then I get at least 10 videos, each with an id, a title and a thumbnail
    And no result is an advert
    And there is a continuation token

  Scenario: The continuation brings more results
    Given a started Clearplay server
    When I search for "lofi hip hop"
    And I ask for the next page
    Then I get at least 5 more results

  Scenario: Filtering by channel returns channels
    Given a started Clearplay server
    When I search for "NASA" filtered by "channel"
    Then the first result is a channel called "NASA"

  Scenario: Upload date and duration filters narrow the results
    Given a started Clearplay server
    When I search for "gatos" uploaded this month and longer than 20 minutes
    Then I get at least 5 videos and every one lasts 20 minutes or more
    And none of them was published a year ago or more

  Scenario: Suggestions complete a prefix
    Given a started Clearplay server
    When I ask for suggestions for "lofi"
    Then I get at least 3 suggestions starting with "lofi"

  Scenario: Restricted Mode is YouTube's own filter
    Given a started Clearplay server
    When I search for "autopsia real" with and without Restricted Mode
    Then Restricted Mode still answers videos
    And most unrestricted videos are missing from the restricted results
