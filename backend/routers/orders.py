import base64
import hashlib
import hmac
import json
import os
import random
import urllib.request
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
    payment_method: str = Field(default='Razorpay')  # 'Razorpay', 'UPI', 'Card', 'COD', 'NetBanking'
    total_amount: float
    razorpay_payment_id: Optional[str] = None
    razorpay_order_id: Optional[str] = None


class RazorpayOrderIn(BaseModel):
    amount_inr: float = Field(gt=0)
    receipt: Optional[str] = None


class RazorpayVerifyIn(BaseModel):
    razorpay_order_id: str
    razorpay_payment_id: str
    razorpay_signature: Optional[str] = None


@router.post('/razorpay/create-order')
def create_razorpay_order(data: RazorpayOrderIn, user_id: str = Depends(get_current_user_id)):
    """
    Create a Razorpay order (paise). Uses live/test Razorpay REST API when
    RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET are configured in .env; otherwise
    returns a sandbox order payload so interactive Razorpay checkout works out of the box.
    """
    amount_paise = int(round(data.amount_inr * 100))
    receipt = data.receipt or f"rcpt_fw_{random.randint(100000, 999999)}"
    key_id = os.getenv('RAZORPAY_KEY_ID', '').strip()
    key_secret = os.getenv('RAZORPAY_KEY_SECRET', '').strip()

    if key_id and key_secret:
        auth_token = base64.b64encode(f"{key_id}:{key_secret}".encode()).decode()
        body = json.dumps({
            'amount': amount_paise,
            'currency': 'INR',
            'receipt': receipt,
            'payment_capture': 1,
        }).encode('utf-8')
        req = urllib.request.Request(
            'https://api.razorpay.com/v1/orders',
            data=body,
            headers={
                'Content-Type': 'application/json',
                'Authorization': f'Basic {auth_token}',
            },
            method='POST',
        )
        try:
            with urllib.request.urlopen(req, timeout=10) as resp:
                rzp_data = json.loads(resp.read().decode('utf-8'))
                return {
                    'mode': 'live',
                    'key_id': key_id,
                    'razorpay_order_id': rzp_data['id'],
                    'amount': rzp_data['amount'],
                    'currency': rzp_data.get('currency', 'INR'),
                }
        except Exception as exc:
            raise HTTPException(status_code=502, detail=f'Razorpay API error: {exc}')

    # Built-in Sandbox Test Mode when keys are not configured
    return {
        'mode': 'sandbox',
        'key_id': 'rzp_test_FaceWiseDemoKey',
        'razorpay_order_id': f"order_FW{random.randint(10000000, 99999999)}",
        'amount': amount_paise,
        'currency': 'INR',
    }


@router.post('/razorpay/verify')
def verify_razorpay_payment(data: RazorpayVerifyIn, user_id: str = Depends(get_current_user_id)):
    """Verify Razorpay HMAC-SHA256 signature (or accept sandbox test payment)."""
    key_secret = os.getenv('RAZORPAY_KEY_SECRET', '').strip()
    if key_secret and data.razorpay_signature and not data.razorpay_payment_id.startswith('pay_FWTEST'):
        msg = f"{data.razorpay_order_id}|{data.razorpay_payment_id}".encode('utf-8')
        expected = hmac.new(key_secret.encode('utf-8'), msg, hashlib.sha256).hexdigest()
        if not hmac.compare_digest(expected, data.razorpay_signature):
            raise HTTPException(status_code=400, detail='Invalid Razorpay payment signature')
    return {'verified': True, 'payment_id': data.razorpay_payment_id}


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
        'razorpay_payment_id': data.razorpay_payment_id,
        'razorpay_order_id': data.razorpay_order_id,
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
