Feature: Watch page parity with youtube.com
  Comments sort and expand their replies, related cards carry their views and age, and the
  description brings its hashtags and chapters — the way youtube.com shows them.

  Scenario: Comments come with YouTube's total and can be sorted by newest
    Given a started Clearplay server
    When I open the comments of "dQw4w9WgXcQ" sorted by "top" and by "newest"
    Then both pages say how many comments there are, as "N comentarios"
    And the newest page starts with a comment published minutes, hours or days ago
    And the two pages start with different comments

  Scenario: A comment's replies can be expanded and paged
    Given a started Clearplay server
    When I open the comments of "dQw4w9WgXcQ"
    Then a comment with replies carries a replies token
    And opening its replies brings at least 1 reply with an author
    And the next replies page brings other replies

  Scenario: Related cards carry their views and age, and the description its hashtags
    Given a started Clearplay server
    When I open the video "dQw4w9WgXcQ"
    Then at least 80 % of its related videos have views and an age
    And it has the hashtags YouTube shows next to the views

  Scenario: A video with chapters lists them
    Given a started Clearplay server
    When I open the video "rfscVS0vtbw"
    Then it has at least 2 chapters, each with a title and a start in seconds
