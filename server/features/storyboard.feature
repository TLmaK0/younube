Feature: Seek preview storyboard
  Hovering the progress bar shows frames from YouTube's storyboard, proxied like every image.

  Scenario: A real video's storyboard sheet comes through the proxy as an image
    Given a started Clearplay server
    When I ask for the streams of video "dQw4w9WgXcQ"
    Then they carry a storyboard grid with its frame size and interval
    And its first sheet comes back through the proxy as an image
