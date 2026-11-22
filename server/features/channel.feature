Feature: Channel pages
  A channel opens by id or by handle, with its header and its tabs.

  Scenario: A channel by handle shows its header and home shelves
    Given a started Clearplay server
    When I open the channel "@NASA"
    Then its header says "NASA" with an avatar and a subscriber count
    And its home tab has at least one shelf of cards
    And its "Other NASA Channels" shelf lists channels with a name, an avatar and subscribers

  Scenario: The videos tab lists videos and pages on
    Given a started Clearplay server
    When I open the "videos" tab of channel "UCLA_DiR1FfKNvjuUpBHmylQ"
    Then I get at least 10 videos
    And the next page brings more videos

  Scenario: The home tab carries the About dialog, the verified badge and the tabs
    Given a started Clearplay server
    When I open the channel "@NASA"
    Then the header is verified and lists the "posts" tab
    And its About has links, a joined date and a total view count

  Scenario: The posts tab lists the channel's posts
    Given a started Clearplay server
    When I open the posts of channel "UCLA_DiR1FfKNvjuUpBHmylQ"
    Then I get at least 1 post with its text and its likes

  Scenario: A search inside the channel finds its videos
    Given a started Clearplay server
    When I search "artemis" inside channel "UCLA_DiR1FfKNvjuUpBHmylQ"
    Then I get at least 5 videos

  Scenario: The popular sort changes the first video of the videos tab
    Given a started Clearplay server
    When I open the "videos" tab of channel "UCLA_DiR1FfKNvjuUpBHmylQ" sorted by "latest" and by "popular"
    Then both are sortable and their first videos differ
