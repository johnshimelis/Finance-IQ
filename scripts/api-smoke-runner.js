const fs = require('fs');
const path = require('path');
const axios = require('axios');
const { performance } = require('perf_hooks');

const defaultStatuses = [200, 201, 202, 204];

function sampleBody(data) {
  if (data === null || data === undefined) return data;
  if (typeof data === 'string') {
    return data.length > 200 ? `${data.slice(0, 197)}...` : data;
  }
  try {
    const json = JSON.stringify(data);
    return json.length > 200 ? `${json.slice(0, 197)}...` : json;
  } catch (error) {
    return '[unserializable body]';
  }
}

async function probeEndpoint(baseUrl, endpoint, cookieHeader) {
  const url = `${baseUrl}${endpoint.path}`;
  const expected = endpoint.expectedStatus || defaultStatuses;

  const headers = Object.assign(
    {
      'User-Agent': 'api-smoke/1.0',
      Accept: 'application/json',
    },
    endpoint.headers || {}
  );

  if (!headers['Content-Type'] && endpoint.body) {
    headers['Content-Type'] = 'application/json';
  }

  if (cookieHeader) {
    headers.Cookie = headers.Cookie || cookieHeader;
  }

  const config = {
    method: endpoint.method,
    url,
    headers,
    timeout: endpoint.timeout || 30000,
    validateStatus: () => true,
    maxRedirects: endpoint.allowRedirect ? 0 : 5,
  };

  if (endpoint.body) {
    config.data = endpoint.body;
  }

  const start = performance.now();
  let response;
  try {
    response = await axios(config);
  } catch (error) {
    if (error.response) {
      response = error.response;
    } else {
      return {
        name: endpoint.name,
        url,
        method: endpoint.method,
        status: 0,
        ok: false,
        expected,
        ms: Math.round(performance.now() - start),
        error: error.message,
      };
    }
  }

  const elapsed = Math.round(performance.now() - start);
  const ok = expected.includes(response.status);

  return {
    name: endpoint.name,
    url,
    method: endpoint.method,
    status: response.status,
    ok,
    expected,
    ms: elapsed,
    bodySample: sampleBody(response.data),
  };
}

async function runApiSmoke({
  baseUrl,
  endpoints,
  cookieHeader,
  onEach,
}) {
  const results = [];

  for (const endpoint of endpoints) {
    if (endpoint.skip) {
      const skippedResult = {
        name: endpoint.name,
        url: `${baseUrl}${endpoint.path}`,
        method: endpoint.method,
        status: null,
        ok: true,
        skipped: true,
        reason: endpoint.skip,
      };
      results.push(skippedResult);
      if (onEach) onEach(skippedResult);
      continue;
    }

    const result = await probeEndpoint(baseUrl, endpoint, cookieHeader);
    results.push(result);
    if (onEach) onEach(result);
  }

  const summary = {
    passed: results.filter((r) => r.ok).length,
    failed: results.filter((r) => !r.ok && !r.skipped).length,
    skipped: results.filter((r) => r.skipped).length,
    total: results.length,
  };

  return { results, summary };
}

function writeReport({ baseUrl, results, summary, outputPath }) {
  const outDir = path.dirname(outputPath);
  if (!fs.existsSync(outDir)) {
    fs.mkdirSync(outDir, { recursive: true });
  }

  fs.writeFileSync(
    outputPath,
    JSON.stringify(
      {
        baseUrl,
        generatedAt: new Date().toISOString(),
        summary,
        results,
      },
      null,
      2
    )
  );
}

module.exports = {
  probeEndpoint,
  runApiSmoke,
  writeReport,
  sampleBody,
};
