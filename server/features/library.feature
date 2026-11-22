Feature: Local library
  Subscriptions live on this machine, survive a restart, and feed the subscriptions page.

  Scenario: A subscription survives a restart and brings its channel's videos
    Given a started Clearplay server with an empty library
    When I subscribe to the channel "UCLA_DiR1FfKNvjuUpBHmylQ" called "NASA"
    Then the library lists "NASA" among the subscriptions
    And after restarting the server it is still listed
    And the subscriptions feed has at least 10 of its videos
    When I unsubscribe from "UCLA_DiR1FfKNvjuUpBHmylQ"
    Then the library has no subscriptions
