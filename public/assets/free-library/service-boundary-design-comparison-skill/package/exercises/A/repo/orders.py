def create_order(db, order_id: str) -> dict:
    db.execute("INSERT INTO orders (id) VALUES (?)", (order_id,))
    db.commit()
    return {"id": order_id}
