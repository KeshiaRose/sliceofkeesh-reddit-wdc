const fetch = require("node-fetch");

exports.getToken = async (code) => {
  try {
    const url = "https://www.reddit.com/api/v1/access_token";
    const parameters = {
      grant_type: "authorization_code",
      code,
      redirect_uri: "https://sliceofkeesh-reddit-wdc.glitch.me/callback",
    };
    let client_auth = btoa(
      `${process.env.CLIENT_ID}:${process.env.CLIENT_SECRET}`
    );
    const body = new URLSearchParams(parameters).toString();
    const options = {
      method: "POST",
      body,
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
        Authorization: `Basic ${client_auth}`,
      },
    };
    const response = await fetch(url, options);
    const data = await response.json();
    if (!data.access_token) throw data ;
    let username = await getIdentity(data.access_token);
    data.username = username;
    return data;
  } catch (error) {
    return { error };
  }
};

async function getIdentity(access_token) {
  try {
    const url = "https://oauth.reddit.com/api/v1/me";
    const options = {
      headers: {
        Authorization: `Bearer ${access_token}`,
      },
    };
    const response = await fetch(url, options);
    const data = await response.json();
    return data.name;
  } catch (error) {
    return { error };
  }
}

exports.refreshToken = async (refresh_token) => {
  try {
    const url = "https://www.reddit.com/api/v1/access_token";
    const parameters = {
      grant_type: "refresh_token",
      refresh_token,
    };
    let client_auth = btoa(
      `${process.env.CLIENT_ID}:${process.env.CLIENT_SECRET}`
    );
    const body = new URLSearchParams(parameters).toString();
    const options = {
      method: "POST",
      body,
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
        Authorization: `Basic ${client_auth}`,
      },
    };
    const response = await fetch(url, options);
    const data = await response.json();
    if (!data.access_token) throw data ;
    return data;
  } catch (error) {
    return { error };
  }
};

exports.getComments = async (username, access_token) => {
  try {
    let comments = [];
    const baseUrl = `https://oauth.reddit.com/user/${username}/comments?limit=100`;
    let url = baseUrl;
    const options = {
      headers: {
        Authorization: `Bearer ${access_token}`,
      },
    };
    let after = null;
    do {
      const response = await fetch(url, options);
      const data = await response.json();
      if (data.error) throw data;
      if (!data.data.children) throw "Something went wrong!";
      for (let item of data.data.children) {
        comments.push({
          id: item.data.id,
          ups: item.data.ups,
          downs: item.data.downs,
          subreddit: item.data.subreddit,
          post_title: item.data.link_title,
          link: item.data.link_permalink,
          created: new Date(item.data.created * 1000).toISOString(),
          body_preview: item.data.body,
        });
      }
      after = data.data.after;
      url = `${baseUrl}&after=${after}`;
    } while (after !== null);
    return comments;
  } catch (error) {
    return { error };
  }
};

exports.getSubmissions = async (username, access_token) => {
  try {
    let submissions = [];
    const baseUrl = `https://oauth.reddit.com/user/${username}/submitted?limit=100`;
    let url = baseUrl;
    const options = {
      headers: {
        Authorization: `Bearer ${access_token}`,
      },
    };
    let after = null;
    do {
      const response = await fetch(url, options);
      const data = await response.json();
      if (data.error) throw data;
      if (!data.data.children) throw "Something went wrong!";
      for (let item of data.data.children) {
        submissions.push({
          id: item.data.id,
          subreddit: item.data.subreddit,
          title: item.data.title,
          ups: item.data.ups,
          downs: item.data.downs,
          link: item.data.url,
          created: new Date(item.data.created * 1000).toISOString(),
          body_preview: item.data.selftext,
        });
      }
      after = data.data.after;
      url = `${baseUrl}&after=${after}`;
    } while (after !== null);
    return submissions;
  } catch (error) {
    return { error };
  }
};
