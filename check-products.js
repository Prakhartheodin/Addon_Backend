import mongoose from 'mongoose';
import Product from './src/models/product.model.js';
import Sales from './src/models/sales.model.js';
import config from './src/config/config.js';
import dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: path.resolve(process.cwd(), '.env') });
if (!process.env.NODE_ENV) {
  process.env.NODE_ENV = 'development';
}

const connectDB = async () => {
  try {
    await mongoose.connect(config.mongoose.url, config.mongoose.options);
    console.log('✅ Connected to MongoDB');
  } catch (error) {
    console.error('❌ MongoDB connection error:', error);
    process.exit(1);
  }
};

const checkProducts = async () => {
  try {
    console.log('\n📦 Checking Products...\n');
    
    const allProducts = await Product.find({}).select('name softwareCode styleCode internalCode').limit(20).lean();
    console.log(`Total products found: ${allProducts.length}`);
    console.log('\nSample products:');
    allProducts.forEach((p, i) => {
      console.log(`  ${i + 1}. Name: "${p.name || 'N/A'}"`);
      console.log(`     Code: ${p.softwareCode || p.styleCode || p.internalCode || 'N/A'}`);
    });
    
    const searchTerm = 'ALLEN SOLLY 123SOCKS';
    console.log(`\n🔍 Searching for: "${searchTerm}"`);
    
    const exactMatch = await Product.findOne({
      name: { $regex: searchTerm, $options: 'i' }
    }).select('name softwareCode styleCode').lean();
    
    if (exactMatch) {
      console.log(`✅ Exact match found: ${exactMatch.name} (ID: ${exactMatch._id})`);
      
      // Check for sales records
      const salesCount = await Sales.countDocuments({ materialCode: exactMatch._id });
      console.log(`\n📊 Sales records for this product: ${salesCount}`);
      
      if (salesCount > 0) {
        const sampleSales = await Sales.find({ materialCode: exactMatch._id })
          .populate('plant', 'storeName city')
          .limit(5)
          .lean();
        
        console.log('\nSample sales records:');
        sampleSales.forEach((sale, i) => {
          console.log(`  ${i + 1}. Date: ${new Date(sale.date).toLocaleDateString()}`);
          console.log(`     Store: ${sale.plant?.storeName || 'N/A'} (${sale.plant?.city || 'N/A'})`);
          console.log(`     Quantity: ${sale.quantity}, NSV: ₹${sale.nsv}`);
        });
      } else {
        console.log('⚠️  No sales records found for this product.');
      }
    } else {
      console.log('❌ No exact match found');
      
      // Try partial matches
      const parts = searchTerm.split(/\s+/);
      console.log(`\nTrying partial matches with: ${parts.join(', ')}`);
      
      for (const part of parts) {
        if (part.length > 2) {
          const matches = await Product.find({
            $or: [
              { name: { $regex: part, $options: 'i' } },
              { softwareCode: { $regex: part, $options: 'i' } },
              { styleCode: { $regex: part, $options: 'i' } }
            ]
          }).select('name softwareCode styleCode').limit(5).lean();
          
          if (matches.length > 0) {
            console.log(`\n  Found ${matches.length} products matching "${part}":`);
            matches.forEach(m => console.log(`    - ${m.name || 'N/A'} (${m.softwareCode || m.styleCode || 'N/A'})`));
          }
        }
      }
    }
    
    console.log('\n✅ Product check completed!\n');
    
  } catch (error) {
    console.error('❌ Error checking products:', error);
  }
};

const main = async () => {
  await connectDB();
  await checkProducts();
  await mongoose.connection.close();
  console.log('Database connection closed.');
  process.exit(0);
};

main().catch((error) => {
  console.error('Fatal error:', error);
  process.exit(1);
});

