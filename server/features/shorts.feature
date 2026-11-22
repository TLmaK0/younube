Feature: Shorts
  The Shorts feed lists real shorts, and each one plays through our proxy like any video.

  Scenario: The feed has shorts that resolve to streams
    Given a started Clearplay server
    When I open the shorts feed
    Then I get at least 5 shorts with an id and a vertical thumbnail
    And every one of the first five resolves to an HLS master or to YouTube's named sign-in wall
