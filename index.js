const Anthropic = require("@anthropic-ai/sdk");
const readline = require("readline");

const client = new Anthropic();

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
});

function question(prompt) {
  return new Promise((resolve) => {
    rl.question(prompt, resolve);
  });
}

async function generatePrimesWithClaude(n) {
  console.log(`\nGenerating prime numbers up to ${n}...`);
  console.log("Communicating with Claude...\n");

  const message = await client.messages.create({
    model: "claude-3-5-sonnet-20241022",
    max_tokens: 1024,
    messages: [
      {
        role: "user",
        content: `Generate all prime numbers up to ${n}. Return ONLY a JSON object with this exact format: {"primes": [list of primes], "count": number, "sum": total}. No other text.`,
      },
    ],
  });

  const content = message.content[0];
  if (content.type !== "text") {
    throw new Error("Expected text response from Claude");
  }

  try {
    const result = JSON.parse(content.text);
    return result;
  } catch {
    throw new Error(`Failed to parse Claude response: ${content.text}`);
  }
}

function generatePrimesLocally(n) {
  if (n < 2) return [];

  const primes = [];
  const sieve = new Array(n + 1).fill(true);
  sieve[0] = sieve[1] = false;

  for (let i = 2; i <= n; i++) {
    if (sieve[i]) {
      primes.push(i);
      for (let j = i * i; j <= n; j += i) {
        sieve[j] = false;
      }
    }
  }

  return primes;
}

async function main() {
  console.log("=== Prime Number Generator ===\n");

  const input = await question("Enter a number N to find all primes up to N: ");
  const n = parseInt(input, 10);

  if (isNaN(n) || n < 0) {
    console.log("Invalid input. Please enter a valid positive number.");
    rl.close();
    return;
  }

  try {
    // Generate primes locally
    console.log("\nGenerating primes locally using Sieve of Eratosthenes...");
    const localPrimes = generatePrimesLocally(n);
    const localCount = localPrimes.length;
    const localSum = localPrimes.reduce((a, b) => a + b, 0);

    console.log(`Found ${localCount} primes up to ${n}`);
    if (localCount <= 100) {
      console.log(`Primes: ${localPrimes.join(", ")}`);
    } else {
      console.log(
        `First 20 primes: ${localPrimes.slice(0, 20).join(", ")}...`
      );
      console.log(
        `Last 20 primes: ...${localPrimes.slice(-20).join(", ")}`
      );
    }
    console.log(`Sum of all primes: ${localSum}`);

    // Also get Claude's verification for smaller numbers
    if (n <= 1000) {
      console.log("\n--- Claude's Verification ---");
      const claudeResult = await generatePrimesWithClaude(n);

      console.log(`Claude found ${claudeResult.count} primes`);
      if (claudeResult.count <= 50) {
        console.log(`Primes: ${claudeResult.primes.join(", ")}`);
      } else {
        console.log(
          `First 20 primes: ${claudeResult.primes.slice(0, 20).join(", ")}...`
        );
        console.log(
          `Last 20 primes: ...${claudeResult.primes.slice(-20).join(", ")}`
        );
      }
      console.log(`Sum according to Claude: ${claudeResult.sum}`);

      // Compare results
      if (
        JSON.stringify(localPrimes) === JSON.stringify(claudeResult.primes)
      ) {
        console.log("\n✓ Results match! Both methods found the same primes.");
      } else {
        console.log(
          "\n⚠ Results differ. Local and Claude results don't match."
        );
      }
    }
  } catch (error) {
    console.error(`Error: ${error.message}`);
  }

  rl.close();
}

main();