Feature: Hashtag pages
  A /hashtag/:tag page lists the videos YouTube files under that hashtag, without adverts.

  Scenario: A hashtag lists its videos
    Given a started Clearplay server
    When I open the hashtag "music"
    Then the page is titled "#music" with a count of videos
    And it lists at least 10 videos, each with an id, a title and a thumbnail

  Scenario: A malformed hashtag is refused with a reason
    Given a started Clearplay server
    When I open the hashtag "not a tag"
    Then the answer is 400 with the reason "bad_request"
