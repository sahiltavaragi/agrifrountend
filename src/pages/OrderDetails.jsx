import { useQuery } from '@tanstack/react-query'
import { useParams, Link } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { supabase } from '../lib/supabase'
import Layout from '../components/Layout'
import { 
  Package, 
  ChevronLeft, 
  CheckCircle, 
  Truck, 
  Clock, 
  MapPin, 
  CreditCard,
  Check,
  XCircle
} from 'lucide-react'
import { motion } from 'framer-motion'

const STEPS = [
  { id: 'pending', label: 'Order Placed', icon: Package },
  { id: 'confirmed', label: 'Confirmed', icon: CheckCircle },
  { id: 'shipped', label: 'Shipped', icon: Truck },
  { id: 'delivered', label: 'Delivered', icon: CheckCircle },
]

const STATUS_ORDER = ['pending', 'confirmed', 'processing', 'shipped', 'delivered']

export default function OrderDetailsPage() {
  const { id } = useParams()
  const { user } = useAuth()

  const { data: order, isLoading, isError, error } = useQuery({
    queryKey: ['order', id],
    queryFn: async () => {
      try {
        const { data, error } = await supabase
          .from('orders')
          .select('*, order_items(*, products(*))')
          .eq('id', id)
          .single()
        if (error) throw error
        return data
      } catch (err) {
        console.error('Order detail fetch error:', err)
        throw err
      }
    },
    enabled: !!user && !!id,
    retry: 1
  })

  if (isLoading) {
    return (
      <Layout>
        <div className="max-w-4xl mx-auto px-4 py-10">
          <div className="skeleton h-8 w-48 mb-8 rounded" />
          <div className="skeleton h-64 rounded-2xl mb-6" />
          <div className="skeleton h-32 rounded-2xl" />
        </div>
      </Layout>
    )
  }

  if (isError) {
    return (
      <Layout>
        <div className="max-w-4xl mx-auto px-4 py-20 text-center">
          <div className="text-5xl mb-4">⚠️</div>
          <h2 className="text-2xl text-white font-bold mb-4">Error loading order</h2>
          <p className="text-gray-400 mb-6">{error?.message || 'Something went wrong'}</p>
          <Link to="/orders" className="btn-primary">Back to Orders</Link>
        </div>
      </Layout>
    )
  }

  if (!order) {
    return (
      <Layout>
        <div className="max-w-4xl mx-auto px-4 py-20 text-center">
          <h2 className="text-2xl text-white font-bold mb-4">Order not found</h2>
          <Link to="/orders" className="btn-primary">Back to Orders</Link>
        </div>
      </Layout>
    )
  }

  const currentStatus = (order.status || 'pending').toLowerCase()
  const isCancelled = currentStatus === 'cancelled'
  const currentStatusIndex = STATUS_ORDER.indexOf(currentStatus)
  
  // Map internal status to our simplified timeline steps
  const getStepStatus = (stepId) => {
    if (isCancelled) return 'pending'
    const stepIndex = STATUS_ORDER.indexOf(stepId === 'confirmed' ? 'confirmed' : stepId)
    const orderIndex = STATUS_ORDER.indexOf(currentStatus)
    
    if (orderIndex >= stepIndex) return 'completed'
    if (orderIndex + 1 === stepIndex) return 'current'
    return 'pending'
  }

  return (
    <Layout>
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10">
        {/* Breadcrumb */}
        <Link to="/orders" className="inline-flex items-center text-gray-400 hover:text-white transition-colors mb-6 group">
          <ChevronLeft size={18} className="group-hover:-translate-x-1 transition-transform" />
          <span>Back to My Orders</span>
        </Link>

        {isCancelled && (
          <div className="bg-red-900/20 border border-red-500/20 rounded-2xl p-4 mb-6 flex items-center gap-3 text-red-400">
            <XCircle size={20} />
            <p className="font-medium">This order was cancelled.</p>
          </div>
        )}

        {/* Order Info Card */}
        <div className="card overflow-hidden mb-6">
          <div className="bg-white/5 px-6 py-4 flex flex-wrap items-center justify-between gap-4 border-b border-white/5">
            <div>
              <p className="text-xs text-gray-400 uppercase tracking-wider mb-1">Order ID</p>
              <h1 className="text-white font-bold text-lg">#{order.id.slice(0,8).toUpperCase()}</h1>
            </div>
            <div className="text-right">
              <p className="text-xs text-gray-400 uppercase tracking-wider mb-1">Placed On</p>
              <p className="text-white font-medium">{new Date(order.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}</p>
            </div>
          </div>

          {/* Delivery Highlight */}
          {!isCancelled && (order.status_updates?.estimated_delivery_date || order.status === 'delivered') && (
            <div className="bg-primary-500/10 px-6 py-4 flex items-center gap-4 border-b border-white/5">
              <div className="w-10 h-10 rounded-full bg-primary-500/20 flex items-center justify-center text-primary-400">
                <Truck size={20} />
              </div>
              <div>
                <p className="text-xs text-primary-400 font-bold uppercase tracking-widest">
                  {order.status === 'delivered' ? 'Delivered On' : 'Estimated Delivery'}
                </p>
                <p className="text-white font-bold text-lg">
                  {new Date(order.status === 'delivered' ? (order.status_updates?.delivered || order.updated_at) : order.status_updates.estimated_delivery_date).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}
                </p>
              </div>
            </div>
          )}

          {/* Tracking Timeline */}
          {!isCancelled && (
            <div className="p-8 border-b border-white/5">
              <div className="relative flex justify-between">
                {/* Progress Line Background */}
                <div className="absolute top-5 left-0 right-0 h-0.5 bg-dark-700 z-0" />
                
                {/* Progress Line Active */}
                <motion.div 
                className="absolute top-5 left-0 h-0.5 bg-primary-500 z-0"
                initial={{ width: 0 }}
                animate={{ width: `${(Math.max(0, Math.min(currentStatusIndex, 4)) / (STATUS_ORDER.length - 1)) * 100}%` }}
                transition={{ duration: 1, ease: "easeOut" }}
              />

              {STEPS.map((step) => {
                const stepStatus = getStepStatus(step.id)
                  const Icon = step.icon
                  
                  return (
                    <div key={step.id} className="relative z-10 flex flex-col items-center">
                      <motion.div 
                        initial={false}
                        animate={{
                          backgroundColor: stepStatus === 'completed' ? '#10b981' : stepStatus === 'current' ? '#059669' : '#1f2937',
                          scale: stepStatus === 'current' ? 1.2 : 1
                        }}
                        className={`w-10 h-10 rounded-full flex items-center justify-center border-4 ${
                          stepStatus === 'completed' ? 'border-primary-500/20' : stepStatus === 'current' ? 'border-primary-500/50' : 'border-dark-800'
                        }`}
                      >
                        {stepStatus === 'completed' ? (
                          <Check size={20} className="text-white" />
                        ) : (
                          <Icon size={20} className={stepStatus === 'current' ? 'text-white' : 'text-gray-500'} />
                        )}
                      </motion.div>
                      <p className={`mt-3 text-xs font-bold text-center ${
                        stepStatus === 'completed' || stepStatus === 'current' ? 'text-white' : 'text-gray-500'
                      }`}>
                        {step.label}
                      </p>
                      {stepStatus === 'completed' && order?.status_updates?.[step.id] && (
                        <p className="text-[10px] text-gray-500 mt-1">
                          {new Date(order.status_updates[step.id]).toLocaleDateString()}
                        </p>
                      )}
                    </div>
                  )
                })}
              </div>
            </div>
          )}

          {/* Items Section */}
          <div className="p-6">
            <h3 className="text-white font-bold mb-4 flex items-center gap-2">
              <Package size={18} className="text-primary-400" />
              Order Items ({order.order_items?.length})
            </h3>
            <div className="space-y-4">
              {order.order_items?.map((item) => (
                <div key={item.id} className="flex gap-4 p-3 rounded-xl bg-white/5 border border-white/5">
                  <div className="w-20 h-20 rounded-lg overflow-hidden bg-dark-700 flex-shrink-0">
                    {item.products?.image_url ? (
                      <img src={item.products.image_url} alt="" className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-3xl">🌿</div>
                    )}
                  </div>
                  <div className="flex-1 flex flex-col justify-center">
                    <h4 className="text-white font-medium mb-1">{item.products?.title}</h4>
                    <p className="text-gray-400 text-sm">Qty: {item.quantity} × ₹{item.price_at_time?.toLocaleString('en-IN')}</p>
                  </div>
                  <div className="text-right flex flex-col justify-center">
                    <p className="text-primary-400 font-bold">₹{(item.quantity * item.price_at_time).toLocaleString('en-IN')}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Details Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Shipping Address */}
          <div className="card p-6">
            <h3 className="text-white font-bold mb-4 flex items-center gap-2">
              <MapPin size={18} className="text-primary-400" />
              Delivery Address
            </h3>
            <div className="text-gray-400 text-sm leading-relaxed">
              {order.delivery_address ? (
                typeof order.delivery_address === 'string' ? (
                  <p className="whitespace-pre-line">{order.delivery_address}</p>
                ) : (
                  <div className="space-y-1">
                    <p className="text-white font-medium">{order.delivery_address.name}</p>
                    <p>{order.delivery_address.line1}</p>
                    <p>{order.delivery_address.city}, {order.delivery_address.state} - {order.delivery_address.pincode}</p>
                    <p className="mt-2 text-xs">Phone: {order.delivery_address.phone}</p>
                  </div>
                )
              ) : (
                <p>No address provided</p>
              )}
            </div>
          </div>

          {/* Payment Summary */}
          <div className="card p-6">
            <h3 className="text-white font-bold mb-4 flex items-center gap-2">
              <CreditCard size={18} className="text-primary-400" />
              Payment Summary
            </h3>
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-gray-400">Payment Method</span>
                <span className="text-white font-medium capitalize">{order.payment_method?.toUpperCase()}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-gray-400">Payment Status</span>
                <span className={`font-medium capitalize ${order.payment_status === 'paid' ? 'text-primary-400' : 'text-yellow-400'}`}>
                  {order.payment_status}
                </span>
              </div>
              <div className="border-t border-white/5 my-2 pt-2 flex justify-between">
                <span className="text-white font-bold">Total Amount</span>
                <span className="text-primary-400 font-bold text-lg">₹{order.total_amount?.toLocaleString('en-IN')}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </Layout>
  )
}
