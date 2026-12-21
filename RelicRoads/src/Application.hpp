#pragma once

#include "EngineTypes.hpp"

class Application {
public:
    bool Initialize();
    void Run();
    void Shutdown();

private:
    void LoadWorld();

    rr::EngineState state_{};
    rr::ECSRegistry ecs_{};
    rr::AssetManager assets_{};
    rr::Camera camera_{};
    bool running_ = false;
};
