import { decide, qualifies, signingLine, validHandle } from "../src/qualify.mjs";

const posts = {
  tibor: "2106408022696477145",
  grokbotter: "2106414275820396562",
  michael: "2106414897982791729",
  tlm: "2106421671725015297",
  jon: "2106122988097519712",
};

async function load(id) {
  const response = await fetch(`https://api.fxtwitter.com/i/status/${id}`, {
    headers: { "User-Agent": "usage-reset-petition", Accept: "application/json" },
  });
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`lookup ${id} ${response.status}`);
  const data = await response.json();
  return data.tweet || null;
}

function assert(name, condition) {
  if (!condition) {
    console.error("FAIL", name);
    process.exitCode = 1;
  } else {
    console.log("ok", name);
  }
}

assert("at-prefix handle", validHandle("@abcdefghijklmno") === true);
assert("bare handle length", validHandle("abcdefghijklmno") === true);
assert("handle too long", validHandle("abcdefghijklmnop") === false);

const tweets = {};
for (const [name, id] of Object.entries(posts)) {
  tweets[name] = await load(id);
}

function need(name) {
  if (!tweets[name]) {
    assert(name + " post can be read", false);
    return false;
  }
  return true;
}

if (need("tibor")) assert("tibor supports", qualifies(tweets.tibor).ok === true);
if (need("jon")) assert("jon names the time", qualifies(tweets.jon).ok === true);
if (need("grokbotter")) assert("grokbotter rejected", qualifies(tweets.grokbotter).ok === false);
if (tweets.michael) assert("michael rejected", qualifies(tweets.michael).ok === false);
else console.log("note michael: that post was deleted, so the old rejection check was skipped");
if (need("tlm")) assert("tlm too vague", qualifies(tweets.tlm).ok === false);

const refusal = {
  text: "I will not sign a Friday 4:45 reset petition",
  author: { screen_name: "someone" },
  quote: { id: "2106122988097519712" },
};
assert("negation rejected", qualifies(refusal).ok === false);

const code = "URP-TEST";
const good = {
  text: signingLine(code),
  author: { screen_name: "CaseCheck", name: "Case" },
  id: "1",
};
assert("issued line passes", decide(good, "casecheck", code).ok === true);
assert("wrong author fails", decide(good, "other", code).ok === false);
if (tweets.tibor) assert("missing code fails", decide(tweets.tibor, "tibor_tee", code).ok === false);

if (process.exitCode) process.exit(process.exitCode);
console.log("qualify checks passed");
