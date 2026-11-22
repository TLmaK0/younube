Feature: Home feed
  The home page is a grid of real videos per topic, never an advert.

  Scenario: A topic chip returns a grid of videos
    Given a started Clearplay server
    When I open the home chip "music"
    Then I get at least 12 videos, each with a duration and an age
    And none of them repeats
