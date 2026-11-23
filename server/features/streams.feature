Feature: Streams without ads
  A video plays from YouTube's own media servers, every byte through our proxy.

  Scenario: A video's HLS master and a segment come through the proxy
    Given a started Clearplay server
    When I ask for the streams of video "dQw4w9WgXcQ"
    Then I get an HLS master
    And every URI in the master points at our proxy
    And a variant playlist fetched through the proxy also points at our proxy
    And the first segment of that variant comes back as bytes

  Scenario: The proxy honours Range requests
    Given a started Clearplay server
    When I ask for the streams of video "dQw4w9WgXcQ"
    Then the audio stream answers bytes 0-1023 through the proxy with status 206

  # Recorded from a datacenter IP, where YouTube walls this video (measured 2026-11-23).
  Scenario: A video behind YouTube's sign-in wall is named, never "unavailable"
    Given a started Clearplay server
    When I ask for the streams of the walled video "jNQXAC9IVRw"
    Then the answer is 403 with the reason "bot_check"
