#pragma once

#include <cstdint>
#include <string>
#include <unordered_map>
#include <vector>

namespace rr {

struct Vec2 {
    float x = 0.0f;
    float y = 0.0f;
};

struct Vec3 {
    float x = 0.0f;
    float y = 0.0f;
    float z = 0.0f;
};

struct EngineState {
    uint64_t frame = 0;
    float deltaTime = 0.0f;
    bool running = false;
    bool paused = false;
    float timeOfDayHours = 8.0f;
};

using Entity = uint32_t;

struct Transform {
    Vec3 position;
    Vec3 rotation;
    Vec3 scale{1.0f, 1.0f, 1.0f};
};

struct RenderMesh {
    uint32_t mesh = 0;
    uint32_t material = 0;
};

struct Character {
    std::string name;
    int health = 100;
    int maxHealth = 100;
    int mana = 50;
    int level = 1;
};

struct Camera {
    Vec3 position{0.0f, 3.2f, 7.5f};
    Vec3 forward{0.0f, -0.25f, -0.97f};
    Vec3 up{0.0f, 1.0f, 0.0f};
    float fov = 60.0f;
};

struct SaveGame {
    std::string map = "village";
    Vec3 playerPosition;
    int level = 1;
    int experience = 0;
    std::vector<uint32_t> inventory;
};

class ECSRegistry {
public:
    Entity CreateEntity() { return nextEntity_++; }
    std::unordered_map<Entity, Transform> transforms;
    std::unordered_map<Entity, RenderMesh> renderMeshes;
    std::unordered_map<Entity, Character> characters;

private:
    Entity nextEntity_ = 1;
};

class AssetManager {
public:
    uint32_t LoadMesh(const std::string& file) { return Intern(meshes_, file); }
    uint32_t LoadTexture(const std::string& file) { return Intern(textures_, file); }
    uint32_t LoadMaterial(const std::string& file) { return Intern(materials_, file); }
    uint32_t LoadAudio(const std::string& file) { return Intern(audio_, file); }

private:
    uint32_t Intern(std::unordered_map<std::string, uint32_t>& table, const std::string& key) {
        if (auto it = table.find(key); it != table.end()) return it->second;
        uint32_t id = nextId_++;
        table.emplace(key, id);
        return id;
    }
    uint32_t nextId_ = 1;
    std::unordered_map<std::string, uint32_t> meshes_;
    std::unordered_map<std::string, uint32_t> textures_;
    std::unordered_map<std::string, uint32_t> materials_;
    std::unordered_map<std::string, uint32_t> audio_;
};

} // namespace rr
