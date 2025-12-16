/**
 * Route Verification Script
 * Tests all backend routes to ensure they're properly connected
 */

const BASE_URL = 'http://localhost:3000/v1';

const routesToTest = [
  // Core Routes
  { method: 'GET', path: '/', description: 'Root endpoint' },
  { method: 'GET', path: '/products/?page=1&limit=10', description: 'Products list' },
  { method: 'GET', path: '/categories/', description: 'Categories list' },
  { method: 'GET', path: '/stores/', description: 'Stores list' },
  
  // Chatbot Routes
  { method: 'POST', path: '/faq/ask', description: 'FAQ ask (chatbot)', body: { question: 'test' } },
  
  // Yarn Management Routes
  { method: 'GET', path: '/yarn-management/yarn-types', description: 'Yarn types' },
  { method: 'GET', path: '/yarn-management/suppliers', description: 'Suppliers' },
  { method: 'GET', path: '/yarn-management/blends', description: 'Blends' },
  { method: 'GET', path: '/yarn-management/colors', description: 'Colors' },
  { method: 'GET', path: '/yarn-management/count-sizes', description: 'Count sizes' },
  { method: 'GET', path: '/yarn-management/yarn-inventories', description: 'Yarn inventories' },
  
  // Machine Routes
  { method: 'GET', path: '/machines', description: 'Machines list' },
  
  // Other Routes
  { method: 'GET', path: '/raw-materials', description: 'Raw materials' },
  { method: 'GET', path: '/processes', description: 'Processes' },
  { method: 'GET', path: '/product-attributes', description: 'Product attributes' },
];

async function testRoute(route) {
  try {
    const url = `${BASE_URL}${route.path}`;
    const options = {
      method: route.method,
      headers: {
        'Content-Type': 'application/json',
      },
    };

    if (route.body) {
      options.body = JSON.stringify(route.body);
    }

    const response = await fetch(url, options);
    const status = response.status;
    const statusText = response.statusText;

    // Try to parse JSON, but don't fail if it's not JSON
    let data = null;
    try {
      data = await response.json();
    } catch (e) {
      data = await response.text();
    }

    return {
      success: status >= 200 && status < 400,
      status,
      statusText,
      data: data ? (typeof data === 'string' ? data.substring(0, 100) : JSON.stringify(data).substring(0, 100)) : null,
    };
  } catch (error) {
    return {
      success: false,
      error: error.message,
    };
  }
}

async function testAllRoutes() {
  console.log('🚀 Testing Backend Routes...\n');
  console.log(`Base URL: ${BASE_URL}\n`);
  console.log('─'.repeat(80));

  const results = [];

  for (const route of routesToTest) {
    const result = await testRoute(route);
    results.push({ route, result });

    const statusIcon = result.success ? '✅' : result.error ? '❌' : '⚠️';
    const statusInfo = result.error 
      ? `ERROR: ${result.error}`
      : `Status: ${result.status} ${result.statusText || ''}`;

    console.log(`${statusIcon} ${route.method} ${route.path.padEnd(50)} ${statusInfo}`);
    
    // Small delay to avoid overwhelming the server
    await new Promise(resolve => setTimeout(resolve, 100));
  }

  console.log('─'.repeat(80));
  
  const successCount = results.filter(r => r.result.success).length;
  const failCount = results.filter(r => !r.result.success).length;
  
  console.log(`\n📊 Summary:`);
  console.log(`   ✅ Successful: ${successCount}/${results.length}`);
  console.log(`   ❌ Failed: ${failCount}/${results.length}`);

  if (failCount > 0) {
    console.log(`\n⚠️  Failed Routes:`);
    results
      .filter(r => !r.result.success)
      .forEach(({ route, result }) => {
        console.log(`   ${route.method} ${route.path}`);
        console.log(`      ${result.error || `Status: ${result.status}`}`);
      });
  }

  return results;
}

// Run tests
testAllRoutes()
  .then(() => {
    console.log('\n✨ Route testing complete!');
    process.exit(0);
  })
  .catch((error) => {
    console.error('\n❌ Test script error:', error);
    process.exit(1);
  });

