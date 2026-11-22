Feature: Captions
  A video's caption tracks are listed with its streams and served as WebVTT from YouTube's timedtext.

  Scenario: A real video's caption track comes back as WebVTT
    Given a started Clearplay server
    When I ask for the streams of video "dQw4w9WgXcQ"
    Then they list an uploaded and an auto-generated caption track
    And the uploaded track comes back as WEBVTT with timed cues

  Scenario: A track the video does not have is named, not empty
    Given a started Clearplay server
    When I ask for the caption track "zz" of video "dQw4w9WgXcQ"
    Then the answer is the reason "not_found"
