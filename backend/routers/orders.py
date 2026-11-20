import random
from datetime import datetime, timezone
from typing import List, Optional

from bson import ObjectId
from fastapi import APIRouter, Depends, HTTPException
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from pydantic import BaseModel, Field

from backend.auth.security import decode_token
from backend.database import db

router = APIRouter(prefix='/orders', tags=['orders'])
bearer = HTTPBearer()


def get_current_user_id(credentials: HTTPAuthorizationCredentials = Depends(bearer)) -> str:
    payload = decode_token(credentials.credentials)
    return payload['sub']


class OrderItem(BaseModel):
    product_id: Optional[str] = None
    name: str
    brand: Optional[str] = None
    shade: Optional[str] = None
    price: float
    quantity: int = 1
    image_url: Optional[str] = None


class ShippingAddress(BaseModel):
    full_name: str
    phone: str
    street: str
    city: str
    state: str
    pincode: str
    is_live_location: bool = False
    coordinates: Optional[dict] = None  # { lat, lng }


class CreateOrderIn(BaseModel):
    items: List[OrderItem]
    shipping_address: ShippingAddress
    payment_method: str = Field(default='UPI')  # 'UPI', 'Card', 'COD', 'NetBanking'
    total_amount: float


@router.post('')
def create_order(data: CreateOrderIn, user_id: str = Depends(get_current_user_id)):
    if not data.items:
        raise HTTPException(status_code=400, detail='Cannot place an empty order')

    # Generate unique stylish Order Number e.g. FW-2026-7842
    order_num = f"FW-{datetime.now().year}-{random.randint(10000, 99999)}"

    order_doc = {
        'user_id': user_id,
        'order_number': order_num,
        'items': [item.model_dump() for item in data.items],
        'shipping_address': data.shipping_address.model_dump(),
        'payment_method': data.payment_method,
        'payment_status': 'Paid' if data.payment_method != 'COD' else 'Pending (Cash on Delivery)',
        'order_status': 'Confirmed',
        'subtotal': sum(item.price * item.quantity for item in data.items),
        'total_amount': data.total_amount,
        'created_at': datetime.now(timezone.utc).isoformat(),
        'estimated_delivery': '3-5 Business Days',
    }

    result = db.orders.insert_one(order_doc)
    order_doc['id'] = str(result.inserted_id)
    if '_id' in order_doc:
        del order_doc['_id']

    return order_doc


@router.get('')
def list_orders(user_id: str = Depends(get_current_user_id)):
    orders = []
    for doc in db.orders.find({'user_id': user_id}).sort('created_at', -1):
        doc['id'] = str(doc.pop('_id'))
        orders.append(doc)
    return orders


@router.get('/{order_id}')
def get_order(order_id: str, user_id: str = Depends(get_current_user_id)):
    try:
        oid = ObjectId(order_id)
    except Exception:
        raise HTTPException(status_code=400, detail='Invalid order ID format')

    doc = db.orders.find_one({'_id': oid, 'user_id': user_id})
    if not doc:
        raise HTTPException(status_code=404, detail='Order not found')

    doc['id'] = str(doc.pop('_id'))
    return doc

