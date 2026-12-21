cmake_minimum_required(VERSION 3.24)
project(RelicRoads VERSION 0.1.0 LANGUAGES CXX)

set(CMAKE_CXX_STANDARD 20)
set(CMAKE_CXX_STANDARD_REQUIRED ON)
set(CMAKE_EXPORT_COMPILE_COMMANDS ON)

add_executable(RelicRoads
  src/main.cpp
  src/Application.cpp
)

target_include_directories(RelicRoads PRIVATE src)

target_compile_options(RelicRoads PRIVATE
  $<$<CXX_COMPILER_ID:MSVC>:/W4 /permissive->
  $<$<NOT:$<CXX_COMPILER_ID:MSVC>>:-Wall -Wextra -Wpedantic>
)
