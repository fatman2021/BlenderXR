#include "Application.hpp"

#include <iostream>

bool Application::Initialize() {
    std::cout << "[RelicRoads] Window.Initialize()\n";
    std::cout << "[RelicRoads] Renderer.Initialize()\n";
    std::cout << "[RelicRoads] Audio.Initialize()\n";
    std::cout << "[RelicRoads] Input.Initialize()\n";
    std::cout << "[RelicRoads] Physics.Initialize()\n";
    std::cout << "[RelicRoads] ECS.Initialize()\n";

    LoadWorld();
    std::cout << "[RelicRoads] World.Initialize()\n";

    assets_.LoadMesh("models/terrain_tile.glb");
    assets_.LoadMesh("models/village_house.glb");
    assets_.LoadMesh("models/temple_pillar.glb");
    assets_.LoadMesh("models/caravan_wagon.glb");
    assets_.LoadMesh("models/horse.glb");
    assets_.LoadTexture("textures/sandstone_albedo.png");
    assets_.LoadMaterial("materials/sandstone_pbr.mat");
    assets_.LoadAudio("audio/silk_road_dawn.ogg");
    std::cout << "[RelicRoads] AssetManager.Initialize()\n";

    running_ = true;
    state_.running = true;
    return true;
}

void Application::LoadWorld() {
    const char* partyNames[4] = {"Tariq (Warden)", "Layla (Scribe)", "Rami (Ranger)", "Samira (Healer)"};
    for (int i = 0; i < 4; ++i) {
        const auto entity = ecs_.CreateEntity();
        ecs_.transforms[entity] = rr::Transform{{static_cast<float>(i) * 1.6f, 0.0f, 0.0f}, {}, {1.0f, 1.0f, 1.0f}};
        ecs_.characters[entity] = rr::Character{partyNames[i], 100, 100, 60, 1};
    }

    const auto boss = ecs_.CreateEntity();
    ecs_.transforms[boss] = rr::Transform{{0.0f, 0.0f, -28.0f}, {}, {1.5f, 1.5f, 1.5f}};
    ecs_.characters[boss] = rr::Character{"Obsidian Warden", 120, 120, 60, 3};

    const auto horse = ecs_.CreateEntity();
    ecs_.transforms[horse] = rr::Transform{{3.5f, 0.0f, 1.2f}, {}, {1.0f, 1.0f, 1.0f}};
    ecs_.characters[horse] = rr::Character{"Caravan Horse", 140, 140, 0, 1};
}

void Application::Run() {
    constexpr uint64_t kSampleFrames = 3;
    while (running_ && state_.frame < kSampleFrames) {
        state_.frame++;
        state_.deltaTime = 1.0f / 60.0f;
        state_.timeOfDayHours += state_.deltaTime * 0.05f;
        std::cout << "[Frame " << state_.frame << "] Timer -> Input -> World -> AI -> Physics -> Animation -> Renderer -> Present\n";
    }
    running_ = false;
}

void Application::Shutdown() {
    state_.running = false;
    std::cout << "[RelicRoads] Shutdown complete.\n";
}
