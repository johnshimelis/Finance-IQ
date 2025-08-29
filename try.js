const axios = require('axios');
const crypto = require('crypto');
const OAuth = require('oauth-1.0a');

// Credentials
const credentials = {
  consumerKey: '36948f877c7315247095e8d25d1c99c0101e669bff13b0c618c10f96a89cebc3',
  consumerSecret: '771062dcd9f6b1c466ba78d58d57705f2157050f132aac0c5df79fe446d194be',
  token: '172c47a0537dc50e348e70b95687114a8964935d5bd6ae6f18d3be8145b0c6f1',
  tokenSecret: 'de591e22b602d9e5cfc33de6d6e25b98c01033b04e22b63d4d2703514f84b269',
  realm: 'TD2968907'
};

// Broken Query (same as Postman)
const requestBody = {
  q: "SELECT child.id, child.name, child.parent, parentClass.name AS parent_name, FROM classification AS child LEFT JOIN classification AS parentClass ON child.parent = parentClass.id"
};

// OAuth instance
const oauth = OAuth({
  consumer: {
    key: credentials.consumerKey,
    secret: credentials.consumerSecret,
  },
  signature_method: 'HMAC-SHA256',
  hash_function(baseString, key) {
    return crypto.createHmac('sha256', key).update(baseString).digest('base64');
  }
});

// Convert body to JSON string
const jsonBody = JSON.stringify(requestBody);

// Prepare signing WITHOUT body (important!)
const requestDataForSigning = {
  url: 'https://td2968907.suitetalk.api.netsuite.com/services/rest/query/v1/suiteql',
  method: 'POST'
};

// Sign
const oauthData = oauth.authorize(requestDataForSigning, {
  key: credentials.token,
  secret: credentials.tokenSecret
});

// Authorization Header
let authHeader = oauth.toHeader(oauthData).Authorization;
authHeader = `OAuth realm="${credentials.realm}", ` + authHeader.replace(/^OAuth\s*/, '');

// Prepare headers
const headers = {
  'Content-Type': 'application/json',
  'Prefer': 'transient',
  'Authorization': authHeader,
  'Accept': '*/*',
  'Cache-Control': 'no-cache',
  'Connection': 'keep-alive',
  'User-Agent': 'PostmanRuntime/7.43.3',
  'Accept-Encoding': 'gzip, deflate, br',
  'Content-Length': Buffer.byteLength(jsonBody),
  'Postman-Token': 'random-generated-token'
};

// Send Request
axios({
  method: 'post',
  url: requestDataForSigning.url,
  headers: headers,
  data: jsonBody,
  validateStatus: function (status) {
    return true; // Accept all HTTP statuses
  }
})
.then(response => {
  console.log('✅ Status:', response.status);
  console.log('✅ Data:', JSON.stringify(response.data, null, 2));
})
.catch(error => {
  console.error('❌ Request Failed:', error.message);
});

// Equivalent cURL
const curlCommand = `curl -X POST "${requestDataForSigning.url}" \\
-H "Content-Type: application/json" \\
-H "Prefer: transient" \\
-H "Authorization: ${authHeader}" \\
-H "Accept: */*" \\
-H "Cache-Control: no-cache" \\
-H "User-Agent: PostmanRuntime/7.43.3" \\
-H "Accept-Encoding: gzip, deflate, br" \\
-H "Postman-Token: random-generated-token" \\
-d '${jsonBody}'`;

console.log('\n🔵 Equivalent cURL Command:\n' + curlCommand);
