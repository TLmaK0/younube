Feature: YouTube playlists
  A public playlist opens with its header and its videos, page after page.

  Scenario: A real playlist lists its videos
    Given a started Clearplay server
    When I open the playlist "PLFgquLnL59alCl_2TQvOiD5Vgm1hCaGSI"
    Then it has a title and an owner
    And it lists at least 5 videos
