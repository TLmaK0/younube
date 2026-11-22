Feature: Channel pages
  A channel opens by id or by handle, with its header and its tabs.

  Scenario: A channel by handle shows its header and home shelves
    Given a started Clearplay server
    When I open the channel "@NASA"
    Then its header says "NASA" with an avatar and a subscriber count
    And its home tab has at least one shelf of cards

  Scenario: The videos tab lists videos and pages on
    Given a started Clearplay server
    When I open the "videos" tab of channel "UCLA_DiR1FfKNvjuUpBHmylQ"
    Then I get at least 10 videos
    And the next page brings more videos
