from sqlalchemy import Column, Integer, String, DateTime, func
from geoalchemy2 import Geometry
from database import Base, engine

class Location(Base):
    __tablename__ = "locations"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(String, index=True)
    # PostGIS geometry type: Point with SRID 4326 (WGS 84)
    geom = Column(Geometry(geometry_type='POINT', srid=4326))
    timestamp = Column(DateTime(timezone=True), server_default=func.now())

# Create the tables in the database
# Note: PostGIS extension must be enabled in the DB: CREATE EXTENSION postgis;
def init_db():
    Base.metadata.create_all(bind=engine)

if __name__ == "__main__":
    init_db()
