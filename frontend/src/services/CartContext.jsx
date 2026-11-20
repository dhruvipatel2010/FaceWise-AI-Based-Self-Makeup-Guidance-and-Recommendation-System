import { createContext, useContext, useState, useEffect } from 'react'

const CartContext = createContext(null)

export function CartProvider({ children }) {
  const [cart, setCart] = useState(() => {
    try {
      const saved = localStorage.getItem('facewise_cart')
      return saved ? JSON.parse(saved) : []
    } catch {
      return []
    }
  })
  const [isCartOpen, setIsCartOpen] = useState(false)
  const [lastAdded, setLastAdded] = useState(null)

  useEffect(() => {
    try {
      localStorage.setItem('facewise_cart', JSON.stringify(cart))
    } catch (e) {
      console.warn('Could not save cart to localStorage', e)
    }
  }, [cart])

  function addToCart(product, quantity = 1) {
    if (!product) return
    const shadeKey = product.shade || 'Default'
    const itemKey = `${product.id || product.name}_${shadeKey}`

    setCart((prev) => {
      const existing = prev.find((item) => item.key === itemKey)
      if (existing) {
        return prev.map((item) =>
          item.key === itemKey ? { ...item, quantity: item.quantity + quantity } : item
        )
      }
      return [
        ...prev,
        {
          key: itemKey,
          id: product.id,
          name: product.name,
          brand: product.brand || 'FaceWise Exclusive',
          shade: product.shade || null,
          price: product.price || 999,
          image_url: product.image_url,
          category: product.category,
          quantity,
        },
      ]
    })

    setLastAdded(product.name)
    setTimeout(() => setLastAdded(null), 3000)
    setIsCartOpen(true)
  }

  function removeFromCart(key) {
    setCart((prev) => prev.filter((item) => item.key !== key))
  }

  function updateQuantity(key, delta) {
    setCart((prev) =>
      prev
        .map((item) => {
          if (item.key === key) {
            const newQty = item.quantity + delta
            return newQty > 0 ? { ...item, quantity: newQty } : null
          }
          return item
        })
        .filter(Boolean)
    )
  }

  function clearCart() {
    setCart([])
    try {
      localStorage.removeItem('facewise_cart')
    } catch (e) {
      // ignore
    }
  }

  const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0)
  const totalPrice = cart.reduce((sum, item) => sum + item.price * item.quantity, 0)

  return (
    <CartContext.Provider
      value={{
        cart,
        addToCart,
        removeFromCart,
        updateQuantity,
        clearCart,
        isCartOpen,
        setIsCartOpen,
        totalItems,
        totalPrice,
        lastAdded,
      }}
    >
      {children}
    </CartContext.Provider>
  )
}

export function useCart() {
  const ctx = useContext(CartContext)
  if (!ctx) throw new Error('useCart must be used inside CartProvider')
  return ctx
}

