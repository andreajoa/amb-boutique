// Preloaded into `next start`: answers Stripe API calls locally and logs the checkout session request.
const nock = require("nock");
const fs = require("node:fs");
nock("https://api.stripe.com").persist()
  .post("/v1/checkout/sessions").reply(200, (uri, body) => {
    fs.appendFileSync("/tmp/stripe-sessions.log", (typeof body === "string" ? body : JSON.stringify(body)) + "\n");
    return { id: "cs_test_mock" + Date.now(), object: "checkout.session", client_secret: "cs_test_mock_secret_x" };
  });
nock.enableNetConnect((host) => !host.includes("api.stripe.com"));
