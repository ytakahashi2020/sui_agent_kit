import * as readline from "readline";
import * as dotenv from "dotenv";
import { SuiAgentKit } from "@getnimbus/sui-agent-kit";

import OpenAI from "openai";

dotenv.config();

const openai = new OpenAI({
  apiKey: process.env.OEPNAI_API_KEY,
});

const tools = [
  {
    type: "function",
    function: {
      name: "get_holdings",
      description: "Get all token balances in the wallet",
      parameters: {
        type: "object",
        properties: {},
      },
    },
  },
];

const agent = new SuiAgentKit(
  process.env.SUI_PRIVATE_KEY,
  process.env.RPC_URL,
  {
    OPENAI_API_KEY: process.env.OEPNAI_API_KEY,
  }
);

async function main() {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  while (true) {
    const input = await new Promise((resolve) => {
      rl.question("\nPrompt: ", resolve);
    });

    const response = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        { role: "system", content: "You are a helpful assistant" },
        { role: "user", content: input },
      ],
      tools: tools,
      tool_choice: "auto",
    });
    const message = response.choices[0].message;
    if (message.tool_calls && message.tool_calls.length > 0) {
      const functionName = message.tool_calls[0].function.name;
      if (functionName === "get_holdings") {
        const balance = await agent.getHoldings();
        const formattedMessage = await openai.chat.completions.create({
          model: "gpt-4o-mini",
          messages: [
            {
              role: "system",
              content:
                "Format the wallet holdings in a nice table format. Show token name, symbol and balance.",
            },
            { role: "user", content: `${JSON.stringify(balance)}` },
          ],
        });
        console.log(formattedMessage.choices[0].message.content);
      }
    } else {
      console.log(message.content);
    }
  }
}

main();
