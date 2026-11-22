Feature: Watch page data
  A video comes with its title, channel, related videos and comments — and no ads among them.

  Scenario: A real video has details, related videos and comments
    Given a started Clearplay server
    When I open the video "dQw4w9WgXcQ"
    Then it has a title, a channel with an id and a description
    And it carries the id it was opened with
    And it names its largest thumbnail, the player's poster
    And it has at least 5 related items, none of them an advert
    And its comments page has at least 5 comments, all with an author and most with text
    And the next comments page brings more comments
