/* global tableau*/

///////////////////////////////////////////////////////////////////////
// Web Data Connector for Reddit										        				 //
// A Tableau Web Data Connector for connecting to your Reddit data.  //
// Author: Keshia Rose                                               //
// Source: https://github.com/KeshiaRose/sliceofkeesh-reddit-wdc     //
// Version 1.0                                                       //
///////////////////////////////////////////////////////////////////////

let myConnector = tableau.makeConnector();

myConnector.init = async function (initCallback) {
  // Set the auth type to custom so Tableau will show the log in button on an auth failure.
  tableau.authType = tableau.authTypeEnum.custom;

  // When the log in button is shown, check to see if you have already authenticated with reddit.
  // If so, save the secrets to tableau.password and submit the connector
  if (
    tableau.phase == tableau.phaseEnum.interactivePhase ||
    tableau.phase == tableau.phaseEnum.authPhase
  ) {
    let cookies = {};
    document.cookie.split(";").forEach(function (c) {
      let [key, value] = c.split("=");
      cookies[key.trim()] = value;
    });
    if (
      cookies.username &&
      cookies.username.length > 0 &&
      cookies.access_token &&
      cookies.access_token.length > 0 &&
      cookies.refresh_token &&
      cookies.refresh_token.length > 0
    ) {
      document.getElementById("login").innerHTML = "...loading";
      tableau.username = cookies.username;
      tableau.password = JSON.stringify({
        access_token: cookies.access_token,
        refresh_token: cookies.refresh_token,
      });
      tableau.connectionName = "Your Reddit Data";
      tableau.submit();
    }
  }

  // Reddit access tokens only last for an hour, make sure to refresh the token whenever you are about to get data.
  if (tableau.phase == tableau.phaseEnum.gatherDataPhase) {
    try {
      const refresh_token = JSON.parse(tableau.password).refresh_token;
      const options = {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ refresh_token }),
      };
      const response = await fetch("/refreshToken", options);
      const data = await response.json();
      if (data.error)
        return tableau.abortForAuth(
          "Failure refreshing access token! " + JSON.stringify(data.error)
        );
      tableau.password = JSON.stringify({
        access_token: data.access_token,
        refresh_token,
      });
    } catch (error) {
      tableau.abortWithError("Something went wrong refreshing the token! " + JSON.stringify(error));
    }
  }

  initCallback();
};

myConnector.getSchema = function (schemaCallback) {
  const commentsCols = [
    {
      id: "id",
      alias: "ID",
      dataType: tableau.dataTypeEnum.string,
    },
    {
      id: "ups",
      alias: "Ups",
      dataType: tableau.dataTypeEnum.int,
    },
    {
      id: "downs",
      alias: "Downs",
      dataType: tableau.dataTypeEnum.int,
    },
    {
      id: "subreddit",
      alias: "Subreddit",
      dataType: tableau.dataTypeEnum.string,
    },
    {
      id: "post_title",
      alias: "Post Title",
      dataType: tableau.dataTypeEnum.string,
    },
    {
      id: "body_preview",
      alias: "Body Preview",
      dataType: tableau.dataTypeEnum.string,
    },
    {
      id: "link",
      alias: "Link",
      dataType: tableau.dataTypeEnum.string,
    },
    {
      id: "created",
      alias: "Created",
      dataType: tableau.dataTypeEnum.datetime,
    },
  ];

  const comments = {
    id: "comments",
    alias: "Comments",
    columns: commentsCols,
  };

  const submissionsCols = [
    {
      id: "id",
      alias: "ID",
      dataType: tableau.dataTypeEnum.string,
    },
    {
      id: "ups",
      alias: "Ups",
      dataType: tableau.dataTypeEnum.int,
    },
    {
      id: "downs",
      alias: "Downs",
      dataType: tableau.dataTypeEnum.int,
    },
    {
      id: "subreddit",
      alias: "Subreddit",
      dataType: tableau.dataTypeEnum.string,
    },
    {
      id: "title",
      alias: "Post Title",
      dataType: tableau.dataTypeEnum.string,
    },
    {
      id: "body_preview",
      alias: "Body Preview",
      dataType: tableau.dataTypeEnum.string,
    },
    {
      id: "link",
      alias: "Link",
      dataType: tableau.dataTypeEnum.string,
    },
    {
      id: "created",
      alias: "Created",
      dataType: tableau.dataTypeEnum.datetime,
    },
  ];
  const submissions = {
    id: "submissions",
    alias: "Submissions",
    columns: submissionsCols,
  };

  schemaCallback([comments, submissions]);
};

myConnector.getData = async function (table, doneCallback) {
  try {
    const username = tableau.username;
    const access_token = JSON.parse(tableau.password).access_token;
    const options = {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ username, access_token }),
    };
    let url = "";
    switch (table.tableInfo.id) {
      case "comments":
        url = "/getComments";
        break;
      case "submissions":
        url = "/getSubmissions";
        break;
    }
    const response = await fetch(url, options);
    const data = await response.json();
    if (data.error)
      return tableau.abortWithError("Failure fetching data! " + JSON.stringify(data.error));
    table.appendRows(data);
    doneCallback();
  } catch (error) {
    tableau.abortWithError("Something went wrong fetching the data! ", error);
  }
};

tableau.registerConnector(myConnector);
window._tableau.triggerInitialization && window._tableau.triggerInitialization(); // Make sure WDC is initialized properly
