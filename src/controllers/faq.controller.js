import httpStatus from 'http-status';
import catchAsync from '../utils/catchAsync.js';
import faqService from '../services/faq.service.js';
import { ProductionOrder, Article } from '../models/production/index.js';

/**
 * Train FAQ with embeddings
 * @route POST /v1/faq/train-faq
 * @param {Object} req.body - {question, answer} object
 * @returns {Object} 201 - Created FAQ vector
 */
const trainFaq = catchAsync(async (req, res) => {
  const { question, answer } = req.body;
  
  if (!question || !answer) {
    return res.status(httpStatus.BAD_REQUEST).json({
      status: 'error',
      message: 'Question and answer are required'
    });
  }
  
  const result = await faqService.trainFAQ({ question, answer });
  
  res.status(httpStatus.CREATED).json({
    status: 'success',
    message: result.message,
    data: result,
    action: result.action
  });
});

/**
 * Ask a question and get relevant answer
 * @route POST /v1/faq/ask
 * @param {Object} req.body - {question: string}
 * @returns {Object} 200 - Relevant answer with metadata
 */
const askQuestion = catchAsync(async (req, res) => {
  const { question } = req.body;
  
  if (!question || typeof question !== 'string' || question.trim().length === 0) {
    return res.status(httpStatus.BAD_REQUEST).json({
      status: 'error',
      message: 'Question is required and must be a non-empty string'
    });
  }
  
  const result = await faqService.askQuestion(question.trim());
  
  res.status(httpStatus.OK).json({
    status: 'success',
    data: result
  });
});

/**
 * Get all FAQ vectors with pagination
 * @route GET /v1/faq
 * @param {Object} req.query - Query parameters for pagination
 * @returns {Object} 200 - Paginated FAQ vectors
 */
const getFaqVectors = catchAsync(async (req, res) => {
  const filter = {};
  const options = {
    sortBy: req.query.sortBy || 'createdAt',
    limit: parseInt(req.query.limit) || 10,
    page: parseInt(req.query.page) || 1,
  };
  
  const result = await faqService.getFaqVectors(filter, options);
  
  res.status(httpStatus.OK).json({
    status: 'success',
    data: result.results,
    pagination: {
      page: result.page,
      limit: result.limit,
      totalPages: result.totalPages,
      totalResults: result.totalResults,
    }
  });
});

/**
 * Delete FAQ vector by ID
 * @route DELETE /v1/faq/:faqId
 * @param {string} req.params.faqId - FAQ ID
 * @returns {Object} 200 - Deleted FAQ
 */
const deleteFaqVector = catchAsync(async (req, res) => {
  const { faqId } = req.params;
  
  const deletedFaq = await faqService.deleteFaqVector(faqId);
  
  res.status(httpStatus.OK).json({
    status: 'success',
    message: 'FAQ deleted successfully',
    data: deletedFaq
  });
});

/**
 * Clear all FAQ vectors
 * @route DELETE /v1/faq
 * @returns {Object} 200 - Deletion result
 */
const clearAllFaqs = catchAsync(async (req, res) => {
  const result = await faqService.clearAllFaqs();
  
  res.status(httpStatus.OK).json({
    status: 'success',
    message: 'All FAQs cleared successfully',
    data: result
  });
});

/**
 * Get autocomplete suggestions for order numbers and article IDs
 * @route GET /v1/faq/autocomplete
 * @param {Object} req.query - { type: 'order' | 'article', query: string }
 * @returns {Object} 200 - Autocomplete suggestions
 */
const getAutocomplete = catchAsync(async (req, res) => {
  const { type, query } = req.query;
  
  if (!type || !['order', 'article'].includes(type)) {
    return res.status(httpStatus.BAD_REQUEST).json({
      status: 'error',
      message: 'Type must be either "order" or "article"'
    });
  }
  
  const searchQuery = query ? query.trim() : '';
  const limit = 20;
  
  if (type === 'order') {
    // Search for order numbers
    const filter = searchQuery 
      ? { orderNumber: { $regex: searchQuery, $options: 'i' } }
      : {};
    
    const orders = await ProductionOrder.find(filter)
      .select('orderNumber')
      .sort({ orderNumber: 1 })
      .limit(limit)
      .lean();
    
    return res.status(httpStatus.OK).json({
      status: 'success',
      data: orders.map(order => ({
        value: order.orderNumber,
        label: order.orderNumber
      }))
    });
  } else if (type === 'article') {
    // Search for article IDs and article numbers
    const filter = searchQuery 
      ? {
          $or: [
            { id: { $regex: searchQuery, $options: 'i' } },
            { articleNumber: { $regex: searchQuery, $options: 'i' } }
          ]
        }
      : {};
    
    const articles = await Article.find(filter)
      .select('id articleNumber orderId')
      .populate('orderId', 'orderNumber')
      .sort({ articleNumber: 1 })
      .limit(limit)
      .lean();
    
    return res.status(httpStatus.OK).json({
      status: 'success',
      data: articles.map(article => ({
        value: article.id,
        label: `${article.articleNumber} (${article.orderId?.orderNumber || 'N/A'})`,
        articleNumber: article.articleNumber,
        orderNumber: article.orderId?.orderNumber
      }))
    });
  }
});

export default {
  trainFaq,
  askQuestion,
  getFaqVectors,
  deleteFaqVector,
  clearAllFaqs,
  getAutocomplete,
};
