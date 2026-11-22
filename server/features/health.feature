Feature: Health
  The API process answers on its health route.

  Scenario: A started server reports it is alive
    Given a started Clearplay server
    When I ask for its health
    Then it answers ok
