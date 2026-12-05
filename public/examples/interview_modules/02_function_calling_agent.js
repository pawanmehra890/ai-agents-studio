import { GoogleGenAI, Type } from '@google/genai';
import 'dotenv/config';

const ai = new GoogleGenAI({ apiKey: process.env.Gemini_API_KEY });

/**
 * INTERVIEW TOPIC: Function Calling (Tool Use)
 * 
 * Question: "How does an LLM interact with live databases, check stock, or call APIs?"
 * Answer: We define tools (Function Declarations). The model reasons about when to call 
 * them, returns the function name and arguments. Our application runs the function 
 * and sends the result back to the model for the final response.
 */

// 1. Mock Database / External API functions
function getProductPrice(productName) {
  const db = {
    'iphone 16': { price: '$799', stock: 12, inStock: true },
    'macbook pro': { price: '$1999', stock: 5, inStock: true },
    'airpods pro': { price: '$249', stock: 0, inStock: false },
  };
  const key = productName.toLowerCase().trim();
  return db[key] || { error: 'Product not found in catalog' };
}

async function runFunctionCallingDemo() {
  console.log('--- MODULE 2: Function Calling (AI Agent Tool Use) ---\n');

  // 2. Define the tool specification for Gemini
  const checkPriceDeclaration = {
    name: 'getProductPrice',
    description: 'Fetches the current price and stock status of an electronics product from the store database.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        productName: {
          type: Type.STRING,
          description: 'The name of the gadget or product (e.g., iPhone 16, MacBook Pro)'
        }
      },
      required: ['productName']
    }
  };

  const userQuestion = 'Is the MacBook Pro available, and how much does it cost?';
  console.log('User Question:', userQuestion);

  // 3. First Call: AI decides which tool to call
  const response1 = await ai.models.generateContent({
    model: process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite',
    contents: userQuestion,
    config: {
      tools: [{ functionDeclarations: [checkPriceDeclaration] }]
    }
  });

  const functionCall = response1.functionCalls?.[0];

  if (functionCall) {
    console.log(`\n🤖 Model decided to call tool: [${functionCall.name}]`);
    console.log('Arguments extracted by AI:', functionCall.args);

    // 4. Execute the actual function in our backend
    const toolResult = getProductPrice(functionCall.args.productName);
    console.log('Database Result returned:', toolResult);

    // 5. Send tool result back to Gemini to synthesize final answer
    // Note: In Gemini 3.x, we pass the original model content (with thoughtSignature)
    const response2 = await ai.models.generateContent({
      model: process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite',
      contents: [
        { role: 'user', parts: [{ text: userQuestion }] },
        response1.candidates[0].content,
        {
          role: 'user',
          parts: [{
            functionResponse: {
              name: functionCall.name,
              response: toolResult,
              id: functionCall.id
            }
          }]
        }
      ],
      config: {
        tools: [{ functionDeclarations: [checkPriceDeclaration] }]
      }
    });

    console.log('\n🤖 Final Agent Response to User:\n', response2.text);
  } else {
    console.log('Direct response (no tool needed):', response1.text);
  }
}

runFunctionCallingDemo();
