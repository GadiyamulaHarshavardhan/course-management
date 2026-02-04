from pydantic import BaseModel, Field


class PaymentOrderCreate(BaseModel):
    program_id: str


class PaymentVerify(BaseModel):
    order_id: str = Field(..., min_length=8)
    payment_id: str = Field(..., min_length=8)
    signature: str = Field(..., min_length=8)
