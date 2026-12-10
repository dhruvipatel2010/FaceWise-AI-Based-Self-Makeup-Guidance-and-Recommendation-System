"""
Saved Looks router — stores user's captured Makeup & Haircut makeover snapshots
with metadata (occasion, face shape, skin tone, shades/cut) so users can view,
download, and reuse them later from their Dashboard.
"""
from datetime import datetime, timezone
from typing import Literal

from bson import ObjectId
from bson.errors import InvalidId
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field

from backend.database import db
from backend.routers.auth import current_user

router = APIRouter(prefix='/looks', tags=['looks'])


class LookIn(BaseModel):
    client_id: str = Field(default='', max_length=80)
    category: Literal['makeup', 'hair']
    title: str = Field(min_length=1, max_length=160)
    occasion: str | None = Field(default=None, max_length=60)
    face_shape: str | None = Field(default=None, max_length=40)
    skin_tone: str | None = Field(default=None, max_length=60)
    details: dict = Field(default_factory=dict)
    before_image: str = Field(min_length=20)
    after_image: str = Field(min_length=20)


def _clean(doc: dict) -> dict:
    return {
        'id': str(doc['_id']),
        'client_id': doc.get('client_id', ''),
        'category': doc.get('category', 'makeup'),
        'title': doc.get('title', 'Saved Look'),
        'occasion': doc.get('occasion'),
        'face_shape': doc.get('face_shape'),
        'skin_tone': doc.get('skin_tone'),
        'details': doc.get('details', {}),
        'before_image': doc.get('before_image', ''),
        'after_image': doc.get('after_image', ''),
        'created_at': doc['created_at'].isoformat() if doc.get('created_at') else '',
    }


@router.post('')
def save_look(data: LookIn, user=Depends(current_user)):
    doc = {
        'user_id': user['sub'],
        'client_id': data.client_id,
        'category': data.category,
        'title': data.title,
        'occasion': data.occasion,
        'face_shape': data.face_shape,
        'skin_tone': data.skin_tone,
        'details': data.details,
        'before_image': data.before_image,
        'after_image': data.after_image,
        'created_at': datetime.now(timezone.utc),
    }
    res = db.saved_looks.insert_one(doc)
    doc['_id'] = res.inserted_id
    return _clean(doc)


@router.get('')
def list_my_looks(user=Depends(current_user)):
    docs = db.saved_looks.find({'user_id': user['sub']}).sort('created_at', -1).limit(30)
    return [_clean(d) for d in docs]


@router.delete('/{look_id}')
def delete_look(look_id: str, user=Depends(current_user)):
    deleted = 0
    try:
        oid = ObjectId(look_id)
        res = db.saved_looks.delete_one({'_id': oid, 'user_id': user['sub']})
        deleted = res.deleted_count
    except InvalidId:
        res = db.saved_looks.delete_one({'client_id': look_id, 'user_id': user['sub']})
        deleted = res.deleted_count

    if not deleted:
        raise HTTPException(404, 'Saved look not found')
    return {'message': 'Deleted'}
